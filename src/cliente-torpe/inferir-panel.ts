// Idea 6 de la ronda 4: crear el panel (.pages.yml de Pages CMS) de una web nueva a partir de sus datos.
// Escribir el panel a mano es de lo más pesado de cada web. Aquí se leen los archivos de datos (JSON, YAML
// y las entradas Markdown) y, por los valores que tienen, se adivina el tipo de cada campo: foto, fecha,
// texto largo, sí/no, número, lista para elegir… Después se le pasa el Cliente Torpe y el buscador de
// reglas, como a cualquier web, y el panel nace con sus reglas.
//
//   npx tsx src/cliente-torpe/inferir-panel.ts --copia webs-de-prueba/mi-web [--salida .pages.yml] [--comparar .pages.yml]
//
// Sin IA: solo reglas sencillas sobre los valores, explicadas una a una en tipoDe().
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, posix } from "node:path";
import YAML from "yaml";

export interface CampoInferido {
  name?: string;
  label?: string;
  type: string;
  required?: boolean;
  list?: boolean;
  fields?: CampoInferido[];
  options?: { values?: string[] };
}

const FOTO = /\.(jpe?g|png|webp|gif|svg|avif)$/i;
const FECHA = /^\d{4}-\d{2}-\d{2}([T ][\d:.]+(Z|[+-]\d{2}:?\d{2})?)?$/; // con o sin hora y zona horaria

/** «titulo_presentacion» → «Titulo presentacion»; «enMano» → «En mano». */
export function etiqueta(nombre: string): string {
  const t = nombre.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ").trim().toLowerCase();
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/**
 * El tipo de un campo por sus valores (todos los que tiene en los datos):
 *   - todos sí/no → boolean; todos números → number; todos con forma de fecha → date
 *   - todos terminan en .jpg, .png… → image
 *   - alguno con saltos de línea o de más de 120 letras → text (texto largo)
 *   - pocos valores distintos que se repiten (al menos 2 veces cada uno de media) → select con esas opciones
 *   - lo demás → string (texto corto)
 * Listas y bloques (arrays y objetos) se miran dentro, campo a campo.
 */
export function tipoDe(valores: unknown[]): CampoInferido {
  const vs = valores.filter((v) => v !== null && v !== undefined && v !== "");
  if (!vs.length) return { type: "string" };
  if (vs.every((v) => Array.isArray(v))) {
    const dentro = (vs as unknown[][]).flat();
    if (dentro.length && dentro.every((x) => x && typeof x === "object" && !Array.isArray(x))) return { type: "object", list: true, fields: camposDe(dentro as Record<string, unknown>[]) };
    return { ...tipoDe(dentro), list: true };
  }
  if (vs.every((v) => v && typeof v === "object")) return { type: "object", fields: camposDe(vs as Record<string, unknown>[]) };
  if (vs.every((v) => typeof v === "boolean")) return { type: "boolean" };
  if (vs.every((v) => typeof v === "number")) return { type: "number" };
  const textos = vs.map(String);
  if (textos.every((t) => FECHA.test(t))) return { type: "date" };
  if (textos.every((t) => FOTO.test(t.trim()))) return { type: "image" };
  if (textos.some((t) => t.includes("\n") || t.length > 120)) return { type: "text" };
  const distintos = [...new Set(textos)];
  if (textos.length >= 4 && distintos.length <= 6 && distintos.length * 2 <= textos.length && distintos.every((t) => t.length <= 30)) return { type: "select", options: { values: distintos.sort() } };
  return { type: "string" };
}

/** Los campos de una lista de objetos (todas las entradas juntas): obligatorio si siempre tiene valor. */
function camposDe(objetos: Record<string, unknown>[]): CampoInferido[] {
  const nombres = [...new Set(objetos.flatMap((o) => Object.keys(o)))];
  return nombres.map((n) => {
    const valores = objetos.map((o) => o[n]);
    const t = tipoDe(valores);
    const siempre = valores.every((v) => v !== undefined && v !== null && v !== "" && !(Array.isArray(v) && !v.length));
    return { name: n, label: etiqueta(n), ...t, ...(siempre && t.type !== "boolean" && t.type !== "object" ? { required: true } : {}) };
  });
}

/** Varias entradas «se parecen» si comparten al menos la mitad de las claves de la que más tiene. */
function seParecen(objetos: unknown[]): boolean {
  const claves = objetos.map((o) => (o && typeof o === "object" && !Array.isArray(o) ? Object.keys(o) : []));
  const comunes = claves[0]?.filter((k) => claves.every((c) => c.includes(k))) ?? [];
  return comunes.length * 2 >= Math.max(...claves.map((c) => c.length), 1);
}

const CODIGO = /\.(astro|[cm]?[jt]sx?|svelte|vue)$/;
const NO_SON_DATOS = /(^|\/)(package(-lock)?|tsconfig[\w.-]*|jsconfig|composer)\.json$/;

/** Archivos JSON o YAML que el código de la web (src/) importa: «import x from "../../business.json"». */
function datosImportados(web: string): string[] {
  const salida = new Set<string>();
  const ver = (rel: string) => {
    const abs = join(web, rel);
    if (!existsSync(abs)) return;
    for (const e of readdirSync(abs, { withFileTypes: true })) {
      if (e.name === "node_modules" || e.name.startsWith(".")) continue;
      const r = `${rel}/${e.name}`;
      if (e.isDirectory()) ver(r);
      else if (CODIGO.test(e.name))
        for (const m of readFileSync(join(web, r), "utf-8").matchAll(/from\s+["'](\.{1,2}\/[^"']+\.(?:json|ya?ml))["']/g)) {
          const destino = posix.normalize(posix.join(posix.dirname(r), m[1]));
          if (!destino.startsWith("..") && !NO_SON_DATOS.test(destino) && existsSync(join(web, destino))) salida.add(destino);
        }
    }
  };
  ver("src");
  return [...salida].sort();
}

const CARPETAS_DATOS = ["datos", "data", "_data", "src/data", "src/_data", "content", "src/content"];
const CARPETAS_FOTOS = ["img/subidas", "img", "images", "assets/images", "public/images", "src/assets/images", "media"];

/** Lee un archivo de datos; si está estropeado (JSON con comentarios, YAML mal escrito) se salta: undefined. */
function leer(f: () => unknown): any {
  try {
    return f();
  } catch {
    return undefined;
  }
}

function frontmatter(texto: string): Record<string, unknown> | undefined {
  const m = texto.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  return m ? leer(() => YAML.parse(m[1])) : undefined;
}

/** El panel entero, como texto YAML listo para guardar en .pages.yml. */
export function inferirPanel(web: string): string {
  const content: Record<string, unknown>[] = [];
  const recorrer = (rel: string) => {
    const abs = join(web, rel);
    if (!existsSync(abs) || !statSync(abs).isDirectory()) return;
    const archivos = readdirSync(abs).sort();
    const nombre = rel.split("/").pop()!;
    // Entradas Markdown: si se parecen entre sí (o solo hay una, de ejemplo) son una colección (noticias,
    // proyectos…); si cada una tiene sus propios campos (contacto, inicio…) son páginas sueltas.
    const mds = archivos.filter((f) => /\.mdx?$/.test(f));
    const cabeceras = mds.map((f) => frontmatter(readFileSync(join(abs, f), "utf-8")) ?? {});
    const texto = { name: "body", label: "Texto", type: "rich-text" };
    if (mds.length && seParecen(cabeceras)) content.push({ name: nombre, label: etiqueta(nombre), type: "collection", path: rel, fields: [...camposDe(cabeceras), texto] });
    else
      mds.forEach((f, i) => {
        const n = f.replace(/\.mdx?$/, "");
        content.push({ name: n, label: etiqueta(n), type: "file", path: `${rel}/${f}`, format: "yaml-frontmatter", fields: [...camposDe([cabeceras[i]]), texto] });
      });
    // y también varias entradas JSON con los mismos campos (al menos la mitad de las claves en común)
    const jsons = archivos.filter((f) => f.endsWith(".json"));
    const objetos = jsons.map((f) => leer(() => JSON.parse(readFileSync(join(abs, f), "utf-8"))));
    const esColeccion = jsons.length >= 2 && seParecen(objetos);
    if (esColeccion) content.push({ name: nombre, label: etiqueta(nombre), type: "collection", path: rel, format: "json", fields: camposDe(objetos) });
    for (const f of archivos) {
      if (esColeccion && f.endsWith(".json")) continue;
      const r = `${rel}/${f}`;
      if (statSync(join(web, r)).isDirectory()) recorrer(r);
      else if (/\.(json|ya?ml)$/.test(f)) archivo(r);
    }
  };
  // un archivo de datos (JSON o YAML): una lista de fichas, o una ficha con sus campos
  const archivo = (r: string) => {
    const texto = readFileSync(join(web, r), "utf-8");
    const datos = leer(() => (r.endsWith(".json") ? JSON.parse(texto) : YAML.parse(texto)));
    const nombre = r.split("/").pop()!.replace(/\.\w+$/, "");
    const base = { name: nombre, label: etiqueta(nombre), type: "file", path: r, format: r.endsWith(".json") ? "json" : "yaml" };
    if (Array.isArray(datos) && datos.every((x) => x && typeof x === "object")) content.push({ ...base, list: true, fields: camposDe(datos) });
    else if (datos && typeof datos === "object" && !Array.isArray(datos)) content.push({ ...base, fields: camposDe([datos]) });
  };
  for (const c of CARPETAS_DATOS) recorrer(c);
  // y los que importa el código de la web aunque estén en otro sitio (business.json en la raíz)
  const vistos = new Set(content.map((c) => String(c.path)));
  for (const r of datosImportados(web)) if (![...vistos].some((v) => r === v || r.startsWith(v + "/"))) archivo(r);
  const fotos = CARPETAS_FOTOS.find((c) => existsSync(join(web, c)));
  const panel = { ...(fotos ? { media: { input: fotos, output: "/" + fotos } } : {}), content };
  return "# Panel creado por la app del Guardián a partir de los datos de la web. Revisa las etiquetas antes de usarlo.\n" + YAML.stringify(panel, { lineWidth: 0 });
}

// ---------- Para el TFM: ¿cuánto se parece al panel hecho a mano? ----------
type Lista = Map<string, string>; // «datos/a.json|modelos.nombre» → tipo

function aplanar(texto: string): Lista {
  const p = YAML.parse(texto);
  const l: Lista = new Map();
  const meter = (pre: string, fields: any[] | undefined) => {
    for (const f of fields ?? []) {
      const k = `${pre}${f.name}`;
      l.set(k, f.type);
      if (f.fields) meter(`${k}.`, f.fields);
    }
  };
  for (const c of p?.content ?? []) meter(`${String(c.path).replace(/^\/+/, "")}|`, c.fields);
  return l;
}

const PARECIDOS = [["text", "rich-text", "string"], ["select", "string"], ["image", "file"]];

export function compararPaneles(generado: string, aMano: string) {
  const g = aplanar(generado);
  const m = aplanar(aMano);
  let encontrados = 0, mismoTipo = 0, casiMismoTipo = 0;
  for (const [k, t] of m) {
    const tg = g.get(k);
    if (!tg) continue;
    encontrados++;
    if (tg === t) mismoTipo++;
    if (tg === t || PARECIDOS.some((p) => p.includes(tg) && p.includes(t))) casiMismoTipo++;
  }
  return { aMano: m.size, generados: g.size, encontrados, mismoTipo, casiMismoTipo, deMas: [...g.keys()].filter((k) => !m.has(k)).length };
}

function arg(n: string) {
  const i = process.argv.indexOf(`--${n}`);
  return i > 0 ? process.argv[i + 1] : undefined;
}

if (process.argv[1]?.endsWith("inferir-panel.ts")) {
  const copia = arg("copia")!;
  const texto = inferirPanel(copia);
  const salida = arg("salida");
  if (salida) writeFileSync(salida, texto);
  else console.log(texto);
  const otro = arg("comparar");
  if (otro) console.error(JSON.stringify(compararPaneles(texto, readFileSync(otro, "utf-8"))));
}
