// Código que se ejecuta, metido desde el panel (revisión de seguridad del 25-12-2026).
//
// Si a un cliente le roban el correo, quien entra en su panel puede escribir en la web. Un texto feo se borra y ya
// está; un programa, no: puede llevar a la visita a otra web o copiar lo que escriba en el formulario de contacto.
// Hasta hoy eso se publicaba, como mucho con un aviso. Ahora frena.
//
// La comprobación: se leen las páginas como las lee el navegador, sin dejar que se ejecute nada, y se apunta lo que
// ejecuta código o manda datos fuera. Solo cuenta lo que antes no estaba y sale de lo que ha escrito el cliente: los
// programas de la propia web no cuentan, y un ejemplo de código en un artículo (que se lee, no se ejecuta) tampoco.
//
// Límite: es una lista de lo conocido. Lo que de verdad protege la clave y el repositorio es que en GitHub la web se
// genera en un trabajo sin permisos (guardian.yml).
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import type { Cambio } from "./cambios.js";
import type { Aviso } from "./comprobaciones.js";
import { sinEjemplos } from "./raros.js";

const PIDESELO = "borra ese trozo; si hace falta de verdad (un mapa, un formulario), pídeselo a quien te lleva la web. Si no lo has puesto tú, cambia la contraseña de tu correo y avísale";

/** Insertar una publicación de estas redes trae su programa. Ya avisa terceros.ts, sin frenar. */
const DE_REDES = /^(?:https?:)?\/\/([\w-]+\.)*(instagram\.com|twitter\.com|x\.com|tiktok\.com|facebook\.net)\//i;

const PROGRAMA = "un programa que se pondría en marcha en el móvil de cada visita";

// Se manda al navegador como texto (tsx añade ayudas al compilar funciones que el navegador no tiene).
// DOMParser lee la página sin cargar ni ejecutar nada de lo que lleva.
const PIEZAS = `((html) => {
  const piezas = [], PROGRAMA = "${PROGRAMA}";
  const pon = (que, valor) => valor && valor.trim() && piezas.push([que, valor]);
  const deFuera = (u) => /^\\s*(https?:)?\\/\\//i.test(u ?? "");
  for (const e of new DOMParser().parseFromString(html, "text/html").querySelectorAll("*")) {
    const tipo = e.localName;
    // un script con datos (type="application/json") no se ejecuta
    if (tipo === "script" && /^(|module|(text|application)\\/(javascript|ecmascript))$/i.test((e.getAttribute("type") ?? "").trim())) pon(PROGRAMA, e.getAttribute("src") || e.textContent);
    if (tipo === "form" && deFuera(e.getAttribute("action"))) pon("un formulario que manda los datos a otra web", e.getAttribute("action"));
    if (tipo === "meta" && /refresh/i.test(e.getAttribute("http-equiv") ?? "")) pon("una orden que lleva a la visita a otra página", e.getAttribute("content"));
    if (tipo === "base") pon("una orden que cambia todos los enlaces", e.getAttribute("href"));
    for (const a of e.attributes) {
      if (/^on/i.test(a.name)) pon(PROGRAMA, a.value);
      if (/^(href|src|action|formaction|xlink:href|srcdoc)$/i.test(a.name)) {
        if (/^(javascript|vbscript):|^data:text\\/html/i.test(a.value.replace(/[\\u0000-\\u0020]/g, ""))) pon("un programa dentro de un enlace", a.value);
        if (a.name === "srcdoc") pon("una página metida dentro de otra", a.value);
      }
    }
  }
  return piezas;
})`;

const textosDe = (v: unknown): string[] => (typeof v === "string" ? [v] : Array.isArray(v) ? v.flatMap(textosDe) : v && typeof v === "object" ? Object.values(v).flatMap(textosDe) : []);
const junto = (t: string) => t.replace(/\s+/g, "").toLowerCase();

/**
 * Los textos van dentro de la plantilla con la que se genera la web en algunos programas (Eleventy, Jekyll) o se leen
 * como código (.mdx). Ahí, una orden entre llaves se ejecuta al generarla, así que no se espera a ver la página.
 */
const ORDEN = /(\{\{|\{%)[^}]*?(\b(constructor|prototype|__proto__|globalThis|process|require|child_process|eval|Function)\b|\[\s*["'`])/;
const ORDEN_MDX = /\{[^{}]*?(\b(constructor|__proto__|globalThis|child_process)\b|\b(process\.|require\s*\(|import\s*\(|eval\s*\(|Function\s*\())|^\s*(import|export)\s.+(from|=|\{)/m;

export async function avisosDePeligro(e: { cambios: Pick<Cambio, "archivo" | "etiqueta" | "antes" | "despues">[]; antes: Map<string, string>; despues: Map<string, string> }): Promise<Aviso[]> {
  const nuevos = e.cambios.flatMap((c) => {
    const texto = textosDe(c.despues).join("\n");
    return texto && texto !== textosDe(c.antes).join("\n") ? [{ donde: c.etiqueta, archivo: c.archivo, texto }] : [];
  });
  const avisos: Aviso[] = nuevos
    .filter((n) => ORDEN.test(n.texto) || (n.archivo.endsWith(".mdx") && ORDEN_MDX.test(sinEjemplos(n.texto))))
    .map((n) => ({ grave: true, donde: n.donde, que: "lleva una orden para el programa que genera la web, y no un texto", hacer: PIDESELO }));
  // «&#106;avascript:» es otra forma de escribir «javascript:»: también se mira
  const sospechosos = nuevos.filter((n) => /<[a-z!/]|script|data:|&#|\bon[a-z]+\s*=/i.test(n.texto) && !avisos.some((a) => a.donde === n.donde));
  const distintas = [...e.despues].filter(([ruta, html]) => e.antes.get(ruta) !== html).slice(0, 40);
  if (!sospechosos.length || !distintas.length) return avisos;

  const navegador = await chromium.launch();
  try {
    const p = await navegador.newPage();
    const leer = (html: string): Promise<[string, string][]> => p.evaluate(`${PIEZAS}(${JSON.stringify(html)})`);
    // lo escrito por el cliente, con los «&#…;» ya convertidos en letras, como hace el navegador
    const enLetras = (t: string): Promise<string> => p.evaluate(`new DOMParser().parseFromString(${JSON.stringify("<textarea>" + t.replace(/<\/textarea/gi, ""))}, "text/html").querySelector("textarea").value`);
    const escrito: { donde: string; texto: string }[] = [];
    for (const s of sospechosos) escrito.push({ donde: s.donde, texto: junto(s.texto + (await enLetras(s.texto))) });
    const ya = new Set<string>();
    for (const [ruta] of distintas) for (const [que, valor] of e.antes.has(ruta) ? await leer(e.antes.get(ruta)!) : []) ya.add(que + junto(valor));
    const dichos = new Set<string>();
    for (const [, html] of distintas)
      for (const [que, valor] of await leer(html)) {
        if (ya.has(que + junto(valor)) || (que === PROGRAMA && DE_REDES.test(valor.trim()))) continue;
        const de = escrito.find((x) => x.texto.includes(junto(valor)));
        if (!de || dichos.has(de.donde)) continue;
        dichos.add(de.donde);
        avisos.push({ grave: true, donde: de.donde, que: `mete en la web ${que}: «${valor.trim().slice(0, 40)}${valor.trim().length > 40 ? "…" : ""}»`, hacer: PIDESELO });
      }
  } finally {
    await navegador.close();
  }
  return avisos;
}

/** Lo subido a la biblioteca de fotos se publica tal cual: una página o un programa ahí es una web dentro de la web. */
const SE_ABRE = /\.(x?html?|xht|m?js|cjs|php\d?|phtml|asp|aspx|jsp|cgi|htaccess)$/i;
const CON_PROGRAMA = /<script|<foreignObject|\son[a-z]+\s*=|(java|vb)script\s*:|data:text\/html/i;

export function avisosDeSubidas(antes: string, despues: string, carpetas: string[]): Aviso[] {
  const avisos: Aviso[] = [];
  const mirar = (ruta: string) => {
    const entero = join(despues, ruta);
    if (!existsSync(entero)) return;
    if (statSync(entero).isDirectory()) return readdirSync(entero).forEach((x) => mirar(`${ruta}/${x}`));
    const svg = /\.svgz?$|\.xml$/i.test(ruta);
    if (!svg && !SE_ABRE.test(ruta)) return;
    const datos = readFileSync(entero);
    if (existsSync(join(antes, ruta)) && readFileSync(join(antes, ruta)).equals(datos)) return;
    if (svg && !CON_PROGRAMA.test(datos.toString("utf-8"))) return;
    avisos.push({ grave: true, donde: `Archivo «${ruta.split("/").pop()}»`, que: svg ? "el dibujo lleva un programa dentro" : "no es una foto ni un documento: es una página o un programa, y quedaría publicado en tu web", hacer: "bórralo de la biblioteca. Si no lo has subido tú, cambia la contraseña de tu correo y avisa a quien te lleva la web" });
  };
  for (const c of new Set(carpetas)) if (c && c !== ".") mirar(c);
  return avisos;
}
