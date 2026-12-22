// Ronda 9, función 5: las fotos que están en la web y nadie usa. Cuando el cliente cambia una foto en su panel,
// la vieja se queda en el repositorio para siempre. Aquí se buscan: una foto sobra si su nombre no aparece en
// ningún archivo de la web. Ante la duda, se da por usada. No borra nada: la app lo propone en GitHub.
//
//   npx tsx src/app/sin-usar.ts --repo dueño/web [--rama contenido] --salida carpeta
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { leerVarios, listaDeArchivos, type ArchivoDelRepo } from "./contenido-web.js";
import { leerBinario } from "./github.js";

const FOTO = /\.(jpe?g|png|webp|avif|gif|heic)$/i;
const TEXTO = /\.(html?|css|scss|js|mjs|cjs|jsx|ts|tsx|json|ya?ml|toml|md|mdx|astro|vue|svelte|njk|liquid|ejs|hbs|xml|txt|svg|webmanifest|php|py|rb|go|sh)$/i;
/** Lo que el navegador o las redes buscan por su nombre, sin que nadie lo escriba. */
const FIJAS = /(^|\/)(favicon|apple-touch-icon|android-chrome|mstile|icon|logo|og|opengraph|twitter|screenshot)[^/]*$/i;
const RECORRE = /(\b(?:readdir\w*|listdir|iterdir|r?glob(?:Sync)?|os\.walk)\s*\(|static_files|fast-glob|globby|resources\.Match)(.*)/g;

const escapar = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** El texto con los nombres escritos siempre igual: «sala%20grande» y «jam\u00f3n» se leen como se ven. */
const claro = (t: string) =>
  t
    .replace(/\\u([0-9a-f]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/(%[0-9a-f]{2})+/gi, (x) => { try { return decodeURIComponent(x); } catch { return x; } })
    .normalize("NFC")
    .toLowerCase();

/** Lo que dice el código sobre las carpetas que recorre: la orden o, si la carpeta va en una variable, el archivo entero. */
const carpetasRecorridas = (texto: string) => [...texto.matchAll(RECORRE)].map(([, , resto]) => (/["'`]/.test(resto) ? resto : texto)).join("\n");

/**
 * Nombres que el código monta por trozos: `img/m-${lugar}.webp`, f"img/_web/{f}" o "img/m-" + lugar. Devuelve lo que
 * cumple cada uno («img/m-*.webp»). Si solo se sabe la terminación («*.webp») no vale: serían todas las fotos.
 */
function porTrozos(texto: string): RegExp[] {
  const salida = new Set<string>();
  for (const [, antes, despues] of texto.matchAll(/([\p{L}\p{N}_./-]*)\$?\{[^{}\n]*[a-z][^{}\n]*\}([\p{L}\p{N}_./-]*)/gu)) if (/[^/.]/.test(antes) && (/[/_-]/.test(antes) || FOTO.test(despues))) salida.add(`${escapar(antes.replace(/^[./]+/, ""))}[^/]*${/\.\w+$/.test(despues) ? `${escapar(despues)}$` : ""}`);
  for (const [, antes] of texto.matchAll(/["'`]([\p{L}\p{N}_./-]*[/_-])["'`]\s*\+/gu)) if (/[^/.]/.test(antes)) salida.add(escapar(antes.replace(/^[./]+/, "")));
  return [...salida].map((r) => new RegExp(`(^|/)${r}`, "u"));
}

export function fotosSinUsar(archivos: ArchivoDelRepo[], textos: Map<string, string>): ArchivoDelRepo[] {
  const todo = claro([...textos.values()].join("\n"));
  const recorren = claro([...textos].filter(([ruta]) => !/\.(md|txt|json)$/.test(ruta)).map(([, t]) => carpetasRecorridas(t)).join("\n"));
  const trozos = porTrozos(todo);
  const palabra = (t: string, donde: string) => new RegExp(`(^|[^\\p{L}\\p{N}_-])${escapar(t.normalize("NFC").toLowerCase())}(?![\\p{L}\\p{N}_-])`, "u").test(donde);
  return archivos
    .filter((a) => FOTO.test(a.ruta) && !FIJAS.test(a.ruta) && !/(^|\/)(\.[^/]+|node_modules)\//.test(a.ruta))
    // se busca el nombre sin «.jpg»: hay webs que ponen la terminación aparte
    .filter((a) => !palabra(basename(a.ruta).replace(/\.[^.]+$/, ""), todo))
    .filter((a) => !palabra(basename(dirname(a.ruta)), recorren))
    .filter((a) => !trozos.some((r) => r.test(a.ruta.normalize("NFC").toLowerCase())))
    .sort((x, y) => y.bytes - x.bytes);
}

export interface SinUsar {
  fecha: string;
  fotos: { archivo: string; huella: string; bytes: number }[];
  de: number; // cuántas fotos hay en total
}

async function main() {
  const arg = (n: string) => (process.argv.includes(`--${n}`) ? process.argv[process.argv.indexOf(`--${n}`) + 1] : undefined);
  const [repo, rama, salida] = [arg("repo")!, arg("rama") ?? "contenido", arg("salida")!];
  rmSync(salida, { recursive: true, force: true });
  mkdirSync(salida, { recursive: true });
  const archivos = await listaDeArchivos(repo, rama, true);
  const rutas = archivos.filter((a) => TEXTO.test(a.ruta) && a.bytes < 2_000_000 && !/(^|\/)(node_modules|\.guardian|\.github)\//.test(a.ruta) && !/(^|\/)package-lock\.json$/.test(a.ruta)).map((a) => a.ruta);
  if (rutas.length > 1500) throw new Error("La web tiene demasiados archivos para mirarlos así.");
  console.log(`Leyendo ${rutas.length} archivos de la web`);
  const textos = await leerVarios(repo, rutas, rama, true);
  // sin haberlo leído todo no se puede decir que una foto sobre
  if (textos.size < rutas.length) throw new Error(`GitHub no ha dejado leer ${rutas.length - textos.size} archivos. Prueba dentro de un rato.`);
  const fotos = fotosSinUsar(archivos, textos);
  for (const [i, f] of fotos.slice(0, 60).entries()) writeFileSync(join(salida, String(i)), await leerBinario(repo, f.sha));
  const r: SinUsar = { fecha: new Date().toISOString(), de: archivos.filter((a) => FOTO.test(a.ruta)).length, fotos: fotos.map((f) => ({ archivo: f.ruta, huella: f.sha, bytes: f.bytes })) };
  writeFileSync(join(salida, "resumen.json"), JSON.stringify(r, null, 2));
  console.log(`${fotos.length} de ${r.de} fotos no salen en ningún archivo`);
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("app/sin-usar.ts")) main().catch((e) => { console.error((e as Error).message); process.exit(1); });
