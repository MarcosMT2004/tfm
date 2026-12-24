// Mejora 8 de la ronda 6 (2026-12-16): accesibilidad en cada cambio.
//
// El cliente puede empeorar la accesibilidad sin romper nada: pone un texto claro sobre una foto clara,
// pega un vídeo de YouTube sin título, deja un título vacío o salta de un título grande a uno pequeño. La
// Ley 11/2023 (Acta Europea de Accesibilidad) obliga desde el 28-6-2025 a tiendas en línea, alojamientos,
// transporte… (las microempresas de servicios están exentas, pero a todas les conviene).
// El Guardián pasa axe-core (la misma comprobación que usan los navegadores y Lighthouse) en la página del
// cambio, antes y después, y avisa (leve: no frena) solo de lo que EMPEORA con ese cambio: lo que ya estaba
// mal no es culpa del cliente y saldría siempre.
import { createRequire } from "node:module";
import { chromium } from "playwright";
import type { Aviso } from "./comprobaciones.js";
import { servir } from "../cliente-torpe/detector.js";

/** Por cada regla de axe que falla: cuántos sitios de la página y un trozo del primero. */
export type Accesibilidad = Record<string, { nodos: number; ejemplo: string }>;

// Lo que puede empeorar el cliente desde el panel, en palabras normales. Lo que ya mira «velocidad y Google»
// (fotos sin texto alternativo, idioma y título de la página) no se repite aquí.
const REGLAS: Record<string, [uno: string, varios: string, hacer: string]> = {
  "color-contrast": ["1 texto nuevo se lee mal: tiene poco contraste con el fondo", "{n} textos nuevos se leen mal: tienen poco contraste con el fondo", "elige otra foto de fondo o un color más oscuro (o más claro) para el texto"],
  "frame-title": ["hay un vídeo o mapa pegado sin título: un lector de pantalla no dice qué es", "hay {n} vídeos o mapas pegados sin título: un lector de pantalla no dice qué son", "Quien te lleva la web puede ponerle un título en la plantilla; avísale"],
  "empty-heading": ["hay un título vacío: un lector de pantalla lo anuncia sin decir nada", "hay {n} títulos vacíos", "rellena el título o bórralo en el panel"],
  "heading-order": ["los títulos saltan de tamaño (de uno grande a uno muy pequeño): cuesta seguir la página", "los títulos saltan de tamaño en {n} sitios", "usa el tamaño de título que va justo debajo del anterior"],
  "link-name": ["hay un enlace sin texto: un lector de pantalla no sabe a dónde lleva", "hay {n} enlaces sin texto", "pon un texto al enlace (o a la foto que hace de enlace)"],
  "button-name": ["hay un botón sin texto", "hay {n} botones sin texto", "pon un texto al botón"],
  "video-caption": ["hay un vídeo sin subtítulos", "hay {n} vídeos sin subtítulos", "añade subtítulos al vídeo"],
  "list": ["una lista está mal formada", "{n} listas están mal formadas", "revisa lo que se ha pegado en la lista"],
  "listitem": ["un elemento de lista está fuera de su lista", "{n} elementos de lista están fuera de su lista", "revisa lo que se ha pegado en la lista"],
};
const YA_MIRADO = new Set(["image-alt", "html-has-lang", "document-title", "html-lang-valid"]);

/** Lo que empeora entre dos revisiones de la misma página (avisos leves). */
export function avisosDeAccesibilidad(antes: Accesibilidad, despues: Accesibilidad, pagina = "/"): Aviso[] {
  const avisos: Aviso[] = [];
  for (const [id, d] of Object.entries(despues)) {
    if (YA_MIRADO.has(id)) continue;
    const n = d.nodos - (antes[id]?.nodos ?? 0);
    if (n <= 0) continue;
    const [uno, varios, hacer] = REGLAS[id] ?? [`hay algo nuevo que cuesta usar con un lector de pantalla (${id})`, `hay {n} cosas nuevas que cuestan usar con un lector de pantalla (${id})`, "Quien te lleva la web lo revisa en la plantilla"];
    avisos.push({ grave: false, donde: `Página ${pagina}`, que: (n === 1 ? uno : varios).replace("{n}", String(n)), hacer });
  }
  return avisos;
}

const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");

/** Pasa axe-core en una página de una web generada (la carpeta), como un móvil. */
export async function revisarAccesibilidad(web: string, pagina: string): Promise<Accesibilidad> {
  const s = await servir(web);
  const navegador = await chromium.launch();
  try {
    const page = await navegador.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto(`${s.url}/${pagina.replace(/index\.html$/, "")}`, { waitUntil: "load" });
    await page.addScriptTag({ path: AXE });
    const fallos = (await page.evaluate(`axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "best-practice"] }, resultTypes: ["violations"] }).then((r) => r.violations.map((v) => ({ id: v.id, nodos: v.nodes.length, ejemplo: (v.nodes[0]?.html ?? "").slice(0, 120) })))`)) as { id: string; nodos: number; ejemplo: string }[];
    return Object.fromEntries(fallos.map((f) => [f.id, { nodos: f.nodos, ejemplo: f.ejemplo }]));
  } finally {
    await navegador.close();
    s.server.close();
  }
}
