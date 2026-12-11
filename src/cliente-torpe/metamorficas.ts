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
import { escribirDatos, leerDatos } from "./datos.js";
import { leerPanel, rutaTexto } from "./panel.js";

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

function paginasHtml(dir: string, base = dir, salida = new Map<string, string>()): Map<string, string> {
  if (!existsSync(dir)) return salida;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const r = join(dir, e.name);
    if (e.isDirectory()) {
      if (!["node_modules", ".git", "build", "datos", "src"].includes(e.name) && !e.name.startsWith(".")) paginasHtml(r, base, salida);
    } else if (e.name.endsWith(".html")) salida.set(r.slice(base.length + 1), textoVisible(readFileSync(r, "utf-8")));
  }
  return salida;
}

/** Marca un texto de un elemento: el primero de 4 letras o más. Devuelve el texto marcado. */
function marcar(x: any, marca: string): string | undefined {
  for (const [k, v] of Object.entries(x ?? {})) {
    if (textosDe(v).length && typeof v === "string") {
      x[k] = `${v.trim()} ${marca}`;
      return x[k];
    }
  }
  for (const v of Object.values(x ?? {})) if (v && typeof v === "object" && !Array.isArray(v)) { const m = marcar(v, marca); if (m) return m; }
  return undefined;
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
  const listas = campos.filter((c) => c.def.type === "object" && c.def.list).map((c) => {
    let v: any = leerDatos(join(copia, c.archivo), c.formato);
    for (const p of c.ruta) v = v?.[p];
    return { c, n: Array.isArray(v) ? v.length : 0 };
  }).filter((l) => l.n >= 2).slice(0, max);
  const generar = async () => {
    // se borra la salida anterior (en Víctor la salida es la propia carpeta: se sobrescribe)
    if (cfg.salida !== ".") rmSync(join(dir, cfg.salida), { recursive: true, force: true });
    const r = await construir(dir, cfg.construir);
    return r.ok ? paginasHtml(join(dir, cfg.salida)) : undefined;
  };
  const filas: any[] = [];
  const t0 = Date.now();
  for (const [i, { c, n }] of listas.entries()) {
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
    let m0: string | undefined, m1: string | undefined, otros: string[] = [];
    const marcarDos = (l: any[]) => {
      m0 = marcar(l[0], `Mq${i}a`);
      m1 = marcar(l[1], `Mq${i}b`);
      otros = [...new Set(l.slice(2).flatMap(textosDe))].filter((t) => !textosDe(l[0]).includes(t) && !textosDe(l[1]).includes(t));
    };
    cambiar(marcarDos);
    const partida = await generar();
    if (!partida || !m0 || !m1) {
      filas.push({ ...fila, resultado: !partida ? "no se genera al marcar" : "sin textos que marcar" });
      continue;
    }
    if (total(partida, m0) === 0) {
      filas.push({ ...fila, resultado: "no se ve en la web" });
      continue;
    }
    const ajenos = [m1, ...otros.filter((t) => total(partida, t) > 0)];
    // 2. DUPLICAR el primero (se pone justo detrás, para que no quede fuera si la web enseña solo los primeros)
    cambiar((l) => { marcarDos(l); l.splice(1, 0, structuredClone(l[0])); });
    const dup = await generar();
    fila.duplicar = dup ? violaDuplicar(partida, dup, [m0], ajenos) : ["no se genera"];
    // 3. INTERCAMBIAR los dos primeros
    cambiar((l) => { marcarDos(l); [l[0], l[1]] = [l[1], l[0]]; });
    const inter = await generar();
    fila.intercambiar = inter ? violaIntercambiar(partida, inter, [m0, m1, ...ajenos.slice(1)]) : ["no se genera"];
    fila.textosMirados = 1 + ajenos.length;
    filas.push(fila);
    console.log(`${fila.lista}: duplicar ${fila.duplicar.length ? "✗ " + fila.duplicar[0] : "✓"} · intercambiar ${fila.intercambiar.length ? "✗ " + fila.intercambiar[0] : "✓"}`);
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
