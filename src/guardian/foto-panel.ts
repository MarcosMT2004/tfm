// Mejora 4 (2026-12-16): el aviso al cliente le enseña DÓNDE está en su panel lo que tiene que arreglar.
//
// Cuando el Guardián frena un cambio, el cliente recibe un correo. Decirle «Año: tiene que ser un número
// entero» no basta si no sabe dónde está «Año» en el panel (puede haber diez series con su año). Aquí se
// prepara:
//   - el camino en palabras: «En tu panel, abre Pintura → Series (nº 2) → campo Año»;
//   - un dibujo del panel (panel.png): los campos de ese bloque, en el orden del panel, con lo que guardó el
//     cliente y el campo que falla marcado en rojo con su nota. Va adjunto al correo junto a las capturas.
// Es un dibujo hecho a partir de .pages.yml (nombres, orden y valores), no una captura de Pages CMS: para
// eso habría que entrar en el panel con la cuenta del cliente, y el Guardián no tiene (ni debe tener) esa
// cuenta. Lo que importa al cliente, los nombres de los campos y su orden, es lo mismo que ve en su panel.
import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import type { CampoPanel, Ruta } from "../cliente-torpe/panel.js";
import { leerDatos } from "../cliente-torpe/datos.js";
import type { ArchivoDeDatos, Cambio } from "./cambios.js";
import type { Aviso } from "./comprobaciones.js";

export interface CampoDibujado {
  etiqueta: string;
  tipo: string;
  valor: string; // como se vería en el panel (las fotos, por su nombre; sí/no; listas, cuántos elementos)
  marcado: boolean;
  foto?: string; // miniatura de la foto (data:…), si el campo es una foto que existe
}

export interface Formulario {
  migas: string[]; // «Pintura», «Series (nº 2)»
  campos: CampoDibujado[];
  nota: string; // qué le pasa al campo marcado
}

/** «Pintura › Series (nº 2) › Año» → el camino en palabras, para el aviso. */
export function pasosEnElPanel(donde: string): string {
  const partes = donde.split(" › ");
  if (partes.length < 2) return `En tu panel, busca el campo **${donde}**`;
  const campo = partes.pop()!;
  return `En tu panel, abre ${partes.map((p) => `**${p}**`).join(" → ")} → campo **${campo}**`;
}

/** Un valor como lo enseña el panel, corto. */
function comoSeVe(d: CampoPanel | undefined, v: unknown): string {
  if (v === undefined || v === null || v === "") return "";
  if (Array.isArray(v)) return `${v.length} ${v.length === 1 ? "elemento" : "elementos"}`;
  if (typeof v === "boolean") return v ? "Sí" : "No";
  if (typeof v === "object") return "…";
  const t = String(v);
  if (d && ["image", "file"].includes(d.type)) return t.split("/").pop() ?? t;
  return t.length > 160 ? t.slice(0, 157) + "…" : t;
}

/**
 * Los campos del bloque donde está `ruta` (los hermanos del campo que falla), con sus valores. Las migas son
 * la sección y, por cada lista, el elemento («Series (nº 2)»), como las etiquetas de los avisos (cambios.ts).
 */
export function formularioDe(archivo: ArchivoDeDatos, datos: any, ruta: Ruta, nota: string, verFoto?: (ruta: string) => string | undefined): Formulario {
  const migas = [archivo.etiqueta];
  let defs: CampoPanel[] = archivo.campos;
  let bloque: any = datos;
  // se baja por la ruta menos el último paso (el campo); un número es la posición en una lista
  for (let i = 0; i < ruta.length - 1; i++) {
    const p = ruta[i];
    if (typeof p === "number") {
      migas[migas.length - 1] += ` (nº ${p + 1})`;
      bloque = bloque?.[p];
      continue;
    }
    const d = defs.find((x) => x.name === p);
    migas.push(d?.label ?? p);
    defs = d?.fields ?? [];
    bloque = bloque?.[p];
  }
  const ultimo = ruta[ruta.length - 1];
  const campos: CampoDibujado[] = defs.map((d) => ({ etiqueta: d.label ?? d.name, tipo: d.type, valor: comoSeVe(d, bloque?.[d.name]), marcado: d.name === ultimo }));
  // las fotos que existen se enseñan en pequeño: así el cliente reconoce qué obra o entrada es
  if (verFoto) defs.forEach((d, i) => d.type === "image" && typeof bloque?.[d.name] === "string" && (campos[i].foto = verFoto(bloque[d.name])));
  return { migas, campos, nota };
}

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** El dibujo del panel en HTML (se fotografía con el navegador). Colores sobrios: solo el rojo del fallo. */
export function htmlDelPanel(f: Formulario): string {
  const campo = (c: CampoDibujado) => {
    const caja = c.tipo === "text" || c.tipo === "rich-text" ? "caja larga" : "caja";
    const valor = (c.foto ? `<img src="${c.foto}" alt="">` : "") + (c.valor ? esc(c.valor) : `<span class="vacio">(vacío)</span>`);
    const nota = c.marcado ? `<div class="nota">⚠ Aquí: ${esc(f.nota)}</div>` : "";
    return `<div class="campo${c.marcado ? " marcado" : ""}"><div class="etiqueta">${esc(c.etiqueta)}</div><div class="${caja}">${valor}</div>${nota}</div>`;
  };
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><style>
  *{box-sizing:border-box} body{margin:0;background:#f4f4f2;font:15px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#1c1c1a}
  .marco{margin:16px;background:#fff;border:1px solid #deded9;border-radius:12px;overflow:hidden}
  .barra{padding:12px 16px;border-bottom:1px solid #ebebe6;font-size:13px;color:#6b6b66}
  .barra b{color:#1c1c1a;font-weight:600}
  .cuerpo{padding:8px 16px 16px}
  .campo{padding:10px 0}
  .etiqueta{font-size:13px;font-weight:600;margin-bottom:4px}
  .caja{border:1px solid #d6d6d0;border-radius:8px;padding:8px 10px;min-height:38px;word-break:break-word}
  .caja.larga{min-height:64px}
  .caja img{height:44px;width:44px;object-fit:cover;border-radius:6px;vertical-align:middle;margin-right:10px}
  .vacio{color:#a3a39c;font-style:italic}
  .marcado{margin:4px -8px;padding:10px 8px;background:#fdf1ef;border-radius:10px}
  .marcado .etiqueta{color:#a5281b}
  .marcado .caja{border:2px solid #c8372a;background:#fff}
  .nota{margin-top:6px;color:#a5281b;font-weight:600;font-size:14px}
  .pie{padding:0 16px 14px;font-size:12px;color:#8a8a84}
  </style></head><body><div class="marco">
  <div class="barra">Tu panel · ${f.migas.map((m, i) => (i === f.migas.length - 1 ? `<b>${esc(m)}</b>` : esc(m))).join(" › ")}</div>
  <div class="cuerpo">${f.campos.map(campo).join("")}</div>
  <div class="pie">Dibujo del panel con lo que guardaste. Corrige el campo en rojo y guarda otra vez.</div>
  </div></body></html>`;
}

/** Fotografía el dibujo con el navegador (Playwright) y lo guarda como PNG. */
export async function fotoDelPanel(html: string, salida: string): Promise<void> {
  const { chromium } = await import("playwright");
  const navegador = await chromium.launch();
  try {
    const page = await navegador.newPage({ viewport: { width: 560, height: 400 }, deviceScaleFactor: 2 });
    await page.setContent(html);
    mkdirSync(dirname(salida), { recursive: true });
    await page.locator(".marco").screenshot({ path: salida });
  } finally {
    await navegador.close();
  }
}

/**
 * Qué campo dibujar: el del primer aviso grave que señala un campo concreto. Si es un campo cambiado, se
 * sabe su ruta; si es uno que falta (Astro: «Notas «carpas» › Resumen»), se busca por su nombre en la entrada.
 */
export function campoADibujar(avisos: Aviso[], cambios: Cambio[], archivos: ArchivoDeDatos[]): { archivo: ArchivoDeDatos; ruta: Ruta; nota: string; donde: string } | undefined {
  for (const a of avisos.filter((x) => x.grave && !x.general)) {
    const c = cambios.find((x) => x.etiqueta === a.donde);
    const archivo = c && archivos.find((x) => x.archivo === c.archivo);
    if (c && archivo) return { archivo, ruta: c.ruta, nota: a.que, donde: a.donde };
    const entrada = archivos.find((x) => a.donde.startsWith(x.etiqueta + " › "));
    const def = entrada?.campos.find((d) => (d.label ?? d.name) === a.donde.slice(entrada.etiqueta.length + 3));
    if (entrada && def) return { archivo: entrada, ruta: [def.name], nota: a.que, donde: a.donde };
  }
  return undefined;
}

/** Dibuja el panel del primer campo con un aviso grave en `salida`. Devuelve el sitio dibujado, o nada. */
export async function dibujarPanel(avisos: Aviso[], cambios: Cambio[], archivos: ArchivoDeDatos[], carpeta: string, salida: string): Promise<string | undefined> {
  const x = campoADibujar(avisos, cambios, archivos);
  if (!x) return undefined;
  const datos = leerDatos(join(carpeta, x.archivo.archivo), x.archivo.formato);
  // miniatura de cada foto que existe en la web (como mucho 3 MB, para no inflar el correo)
  const verFoto = (r: string) => {
    const f = join(carpeta, r.replace(/^\/+/, ""));
    const tipo = r.match(/\.(jpe?g|png|webp|gif)$/i)?.[1].toLowerCase().replace("jpg", "jpeg");
    if (!tipo || !existsSync(f) || statSync(f).size > 3e6) return undefined;
    return `data:image/${tipo};base64,${readFileSync(f).toString("base64")}`;
  };
  await fotoDelPanel(htmlDelPanel(formularioDe(x.archivo, datos, x.ruta, x.nota, verFoto)), salida);
  return x.donde;
}
