// Ampliación 5: saber si algo está roto sin decidirlo «a ojo» (relaciones metamórficas).
// No se dice «esta página está mal», sino que se comprueban relaciones que siempre tienen que cumplirse
// entre dos versiones de la web:
//   - DUPLICAR: si se repite una obra de una lista, sus textos salen el doble de veces y los de las demás
//     obras, las mismas veces que antes (no se pierde ni se esconde nada).
//   - INTERCAMBIAR: si se cambian de orden dos obras, cada texto sale las mismas veces.
// Para que la cuenta sea exacta, cada obra probada lleva antes una marca en un texto («Il muro Mqa»):
// así se cuenta solo esa obra, aunque otro sitio de la web repita el mismo título.
//
//   npx tsx src/cliente-torpe/metamorficas.ts --web webs/victorcorts.json --copia webs-de-prueba/victorcorts-actual-d2e78eb [--max 8]
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { leerConfig } from "./config.js";
import { construir } from "./detector.js";
import { escribirDatos, formatoDe, leerDatos } from "./datos.js";
import YAML from "yaml";
import { CampoPanel, leerPanel, rutaTexto } from "./panel.js";
import { archivoDelPanel } from "./panel.js";

/** La letra de un número de Unicode; si el número no existe, se deja el texto como estaba. */
const letra = (n: number, original: string) => (n <= 0x10ffff ? String.fromCodePoint(n) : original);

/** El texto que ve quien visita la página: sin etiquetas, scripts ni estilos. */
export function textoVisible(html: string): string {
  return html
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#x([0-9a-f]+);/gi, (t, h) => letra(parseInt(h, 16), t)) // &#x2019; → ’
    .replace(/&#(\d+);/g, (t, d) => letra(Number(d), t)) // &#233; → é
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

/** Los textos de un elemento (también los de sus bloques), de 4 letras o más y que no son rutas. */
export function textosDe(x: any): string[] {
  if (typeof x === "string") return x.trim().length >= 4 && !/^\/|^https?:|\.(jpe?g|png|webp|svg|pdf)$/i.test(x) ? [x.trim()] : [];
  if (Array.isArray(x)) return x.flatMap(textosDe);
  if (x && typeof x === "object") return Object.values(x).flatMap(textosDe);
  return [];
}

/** Veces que sale un texto (sin solaparse). */
export function contar(texto: string, buscado: string): number {
  return buscado ? texto.split(buscado).length - 1 : 0;
}

const total = (paginas: Map<string, string>, t: string) => [...paginas.values()].reduce((s, p) => s + contar(p, t), 0);
const veces = (n: number) => `${n} ${n === 1 ? "vez" : "veces"}`;

/** DUPLICAR: los textos propios (de la obra repetida) salen el doble; los ajenos, igual que antes. */
export function violaDuplicar(antes: Map<string, string>, despues: Map<string, string>, propios: string[], ajenos: string[]): string[] {
  const fallos: string[] = [];
  for (const t of propios) {
    const a = total(antes, t), d = total(despues, t);
    if (d !== 2 * a) fallos.push(`«${t}» sale ${veces(d)} y debería salir ${2 * a} (el doble)`);
  }
  for (const t of ajenos) {
    const a = total(antes, t), d = total(despues, t);
    if (d !== a) fallos.push(`«${t}» salía ${veces(a)} y ahora ${d} (no debería cambiar)`);
  }
  return fallos;
}

/** INTERCAMBIAR: cambiar el orden no añade ni quita nada. */
export function violaIntercambiar(antes: Map<string, string>, despues: Map<string, string>, textos: string[]): string[] {
  return textos.flatMap((t) => {
    const a = total(antes, t), d = total(despues, t);
    return d === a ? [] : [`«${t}» salía ${veces(a)} y ahora ${d} (solo ha cambiado el orden)`];
  });
}

// ---------- Programa: probar las relaciones en una copia de la web ----------

/** Texto visible de cada página HTML de la web generada (también lo usa el Guardián). */
export function paginasHtml(dir: string, base = dir, salida = new Map<string, string>()): Map<string, string> {
  if (!existsSync(dir)) return salida;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const r = join(dir, e.name);
    if (e.isDirectory()) {
      if (!["node_modules", ".git", "build", "datos", "src"].includes(e.name) && !e.name.startsWith(".")) paginasHtml(r, base, salida);
    } else if (e.name.endsWith(".html")) salida.set(r.slice(base.length + 1), textoVisible(readFileSync(r, "utf-8")));
  }
  return salida;
}

/**
 * Marca los textos de un elemento (también los de sus bloques) con la misma marca y los devuelve. Solo
 * los campos de texto libre del panel (string o text sin «pattern»): una fecha, un desplegable o un enlace
 * marcados dejarían de ser válidos y la web no se generaría. Se marcan todos porque no se sabe cuáles
 * enseña la web (un «ancla» o un texto alternativo no se ven).
 */
function marcar(x: any, marca: string, defs: CampoPanel[]): string[] {
  const marcados: string[] = [];
  for (const d of defs) {
    const v = x?.[d.name];
    if (["string", "text"].includes(d.type) && !d.pattern && typeof v === "string" && textosDe(v).length) marcados.push((x[d.name] = `${v.trim()} ${marca}`));
    else if (d.type === "object" && d.fields && v && typeof v === "object")
      marcados.push(...(Array.isArray(v) ? v : [v]).flatMap((e) => (e && typeof e === "object" ? marcar(e, marca, d.fields!) : [])));
  }
  return marcados;
}

/** Una ruta con posiciones de listas ([«series», 0, «obras»]) en todas las posiciones que hay en los datos:
 * el panel da solo la del primer elemento, y un fallo puede estar en otro (Víctor: «salta el primero» solo
 * en las series de mosaico, que no son la primera). */
export function todasLasPosiciones(datos: any, ruta: (string | number)[], desde = 0): (string | number)[][] {
  const i = ruta.findIndex((p, j) => j >= desde && typeof p === "number");
  if (i < 0) return [ruta];
  let lista: any = datos;
  for (const p of ruta.slice(0, i)) lista = lista?.[p];
  const n = Array.isArray(lista) ? lista.length : 0;
  return Array.from({ length: n }, (_, k) => todasLasPosiciones(datos, [...ruta.slice(0, i), k, ...ruta.slice(i + 1)], i + 1)).flat();
}

async function main() {
  const arg = (n: string) => (process.argv.includes(`--${n}`) ? process.argv[process.argv.indexOf(`--${n}`) + 1] : undefined);
  const cfg = leerConfig(arg("web")!);
  const copia = resolve(arg("copia")!);
  const max = Number(arg("max") ?? 8);
  const dir = resolve("resultados/tmp/metamorficas", copia.split("/").pop()!);
  rmSync(dir, { recursive: true, force: true });
  cpSync(copia, dir, { recursive: true, verbatimSymlinks: true, filter: (s) => !s.includes("node_modules") });
  if (existsSync(join(copia, "node_modules"))) symlinkSync(join(copia, "node_modules"), join(dir, "node_modules"));
  const { campos } = leerPanel(copia, cfg.panel);
  // listas de bloques con 2 elementos o más (obras, proyectos, horarios…)
  // (una lista dentro de otra, en cada elemento de fuera: todasLasPosiciones)
  const listas = campos.filter((c) => c.def.type === "object" && c.def.list).flatMap((c) => {
    const datos = leerDatos(join(copia, c.archivo), c.formato);
    return todasLasPosiciones(datos, c.ruta).map((ruta) => {
      let v: any = datos;
      for (const p of ruta) v = v?.[p];
      return { c: { ...c, ruta }, n: Array.isArray(v) ? v.length : 0 };
    });
  }).filter((l) => l.n >= 2).slice(0, max);
  let ultimoError = "";
  const generar = async () => {
    // se borra la salida anterior (en Víctor la salida es la propia carpeta: se sobrescribe)
    if (cfg.salida !== ".") rmSync(join(dir, cfg.salida), { recursive: true, force: true });
    const r = await construir(dir, cfg.construir);
    if (!r.ok) ultimoError = r.salida.trim().split("\n").slice(-3).join(" ").slice(0, 300);
    return r.ok ? paginasHtml(join(dir, cfg.salida)) : undefined;
  };
  const filas: any[] = [];
  const t0 = Date.now();
  // cada prueba empieza con los archivos de datos como en la copia original
  const restaurar = () => new Set(listas.map((l) => l.c.archivo)).forEach((a) => cpSync(join(copia, a), join(dir, a)));
  for (const [i, { c, n }] of listas.entries()) {
    restaurar();
    const archivo = join(dir, c.archivo);
    const original = readFileSync(join(copia, c.archivo), "utf-8");
    const cambiar = (f: (lista: any[]) => void) => {
      writeFileSync(archivo, original);
      const datos = leerDatos(archivo, c.formato);
      let lista: any = datos;
      for (const p of c.ruta) lista = lista[p];
      f(lista);
      escribirDatos(archivo, c.formato, datos);
    };
    const fila: any = { lista: rutaTexto(c), etiqueta: c.def.label ?? c.def.name, elementos: n };
    // 1. Versión de partida: los dos primeros elementos marcados
    let m0: string[] = [], m1: string[] = [], otros: string[] = [];
    const marcarDos = (l: any[]) => {
      m0 = marcar(l[0], `Mq${i}a`, c.def.fields ?? []);
      m1 = marcar(l[1], `Mq${i}b`, c.def.fields ?? []);
      // textos de los demás elementos; fuera los que están dentro de un texto marcado («2026» dentro de
      // «2026 Mq6a»), porque al contar se contarían también ahí
      otros = [...new Set(l.slice(2).flatMap(textosDe))].filter((t) => ![...m0, ...m1].some((m) => m.includes(t)));
    };
    cambiar(marcarDos);
    const partida = await generar();
    if (!partida || !m0.length || !m1.length) {
      filas.push({ ...fila, resultado: !partida ? "no se genera al marcar" : "sin textos que marcar", error: !partida ? ultimoError : undefined });
      continue;
    }
    // solo cuentan los textos que la web enseña
    const propios = m0.filter((t) => total(partida, t) > 0);
    const ajenos = [...m1, ...otros].filter((t) => total(partida, t) > 0);
    if (!propios.length && !ajenos.length) {
      filas.push({ ...fila, resultado: "no se ve en la web" });
      continue;
    }
    // 2. DUPLICAR el primero (se pone justo detrás, para que no quede fuera si la web enseña solo los primeros).
    // Si el primero no se ve pero los demás sí, no se puede duplicar, pero sí intercambiar: si la web se
    // salta el primero, el segundo desaparece al pasar a primero (antes se daba por «no se ve en la web»).
    if (propios.length) {
      cambiar((l) => { marcarDos(l); l.splice(1, 0, structuredClone(l[0])); });
      const dup = await generar();
      fila.duplicar = dup ? violaDuplicar(partida, dup, propios, ajenos) : ["no se genera"];
    } else fila.duplicar = [];
    if (!propios.length) fila.primeroNoSeVe = true;
    // 3. INTERCAMBIAR los dos primeros
    cambiar((l) => { marcarDos(l); [l[0], l[1]] = [l[1], l[0]]; });
    const inter = await generar();
    fila.intercambiar = inter ? violaIntercambiar(partida, inter, [...propios, ...ajenos]) : ["no se genera"];
    fila.textosMirados = propios.length + ajenos.length;
    filas.push(fila);
    console.log(`${fila.lista}: duplicar ${fila.duplicar.length ? "✗ " + fila.duplicar[0] : "✓"} · intercambiar ${fila.intercambiar.length ? "✗ " + fila.intercambiar[0] : "✓"}`);
  }
  restaurar();
  // DUPLICAR una entrada de una colección (una noticia, un proyecto, una asociación más): se copia la
  // primera con otro nombre de archivo y sus textos marcados. Las demás entradas no deberían cambiar.
  const panel = archivoDelPanel(join(copia, cfg.panel));
  for (const [i, e] of (panel.content ?? []).entries()) {
    if (e.type !== "collection") continue;
    const carpeta = String(e.path).replace(/^\/+|\/+$/g, "");
    if (!existsSync(join(copia, carpeta))) continue;
    const entradas = readdirSync(join(copia, carpeta)).filter((f) => /\.(md|mdx|json|ya?ml)$/.test(f)).sort();
    if (entradas.length < 2) continue;
    const fila: any = { lista: `colección ${e.name}`, etiqueta: e.label ?? e.name, elementos: entradas.length };
    const formato = formatoDe(entradas[0], e.format);
    const leer = (f: string) => leerDatos(join(copia, carpeta, f), formato);
    const primera = leer(entradas[0]);
    const { body, ...cabecera } = primera; // el texto largo (body) no se marca: se cuentan los campos
    const m0 = marcar(cabecera, `Mq${100 + i}a`, e.fields ?? []);
    const nueva = join(dir, carpeta, entradas[0].replace(/(\.\w+)$/, "-mq$1"));
    // partida: la primera entrada marcada
    writeFileSync(join(dir, carpeta, entradas[0]), readFileSync(join(copia, carpeta, entradas[0])));
    escribirDatos(join(dir, carpeta, entradas[0]), formato, { ...cabecera, body });
    const partida = await generar();
    const otros = [...new Set(entradas.slice(1).flatMap((f) => { const { body: _b, ...c } = leer(f); return textosDe(c); }))].filter((t) => !m0.some((m) => m.includes(t)));
    if (!partida) Object.assign(fila, { resultado: "no se genera al marcar", error: ultimoError });
    else {
      const propios = m0.filter((t) => total(partida, t) > 0);
      const ajenos = otros.filter((t) => total(partida, t) > 0);
      if (!propios.length) fila.resultado = "no se ve en la web";
      else {
        escribirDatos(nueva, formato, { ...cabecera, body });
        const dup = await generar();
        fila.duplicar = dup ? violaDuplicar(partida, dup, propios, ajenos) : ["no se genera"];
        fila.textosMirados = propios.length + ajenos.length;
        console.log(`${fila.lista}: duplicar ${fila.duplicar.length ? "✗ " + fila.duplicar[0] : "✓"}`);
      }
    }
    // se deja la colección como estaba
    rmSync(nueva, { force: true });
    writeFileSync(join(dir, carpeta, entradas[0]), readFileSync(join(copia, carpeta, entradas[0])));
    filas.push(fila);
    if (filas.length >= max * 2) break;
  }
  const salida = { web: cfg.nombre, listas: filas, minutos: +((Date.now() - t0) / 60000).toFixed(1) };
  const json = arg("json");
  if (json) {
    mkdirSync(resolve(json, ".."), { recursive: true });
    writeFileSync(json, JSON.stringify(salida, null, 2));
  }
  console.log(`${filas.length} listas en ${salida.minutos} min`);
}

if (process.argv[1]?.endsWith("metamorficas.ts")) main().catch((e) => { console.error(e); process.exit(1); });
