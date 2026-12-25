// Cosas que no pueden ser (24-12). El Guardián no vio casi ninguno de 12 despistes escritos antes de medirlo en webs nuevas:
// anunciar «lunes 25 de diciembre de 2026» (es viernes), un 31 de noviembre, las 13:75, un paréntesis sin cerrar, el nombre
// de una foto en el sitio del título… No hace falta entender el texto: basta con el calendario y con contar. Solo avisa.
import type { Aviso } from "./comprobaciones.js";
import { sinEjemplos } from "./raros.js";

interface Cambio {
  etiqueta: string;
  antes: unknown;
  despues: unknown;
  def?: { name?: string; label?: string; type?: string };
}
type Fallo = { que: string; hacer: string };
/** Lo que se sabe del cambio al mirar un texto. «nuevo»: el trozo no estaba ya en la web. */
interface Contexto {
  web: string;
  hoy: Date;
  nuevo: (trozo: string) => boolean;
}

const DIAS = [["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"], ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]];
const MESES = [["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"], ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"]];
const liso = (t: string) => t.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
const una = (l: string[][]) => l.flat().map((x) => x.replace("é", "[eé]").replace("á", "[aá]")).join("|");
const cual = (l: string[][], palabra: string) => Math.max(...l.map((x) => x.findIndex((y) => liso(y) === liso(palabra))));
const [D, M, ANO] = [`(?<dia>${una(DIAS)})`, `(?<mes>${una(MESES)})`, "(?:,?\\s+(?:de\\s+|del\\s+)?(?<ano>(?:19|20)\\d{2}))?(?!\\d)"];
/** «25 de diciembre de 2026», «25th of December 2026» y «December 25, 2026», con el día de la semana delante o sin él. */
const FECHAS = [new RegExp(`(?<![\\p{L}\\d])(?:${D},?\\s+(?:d[ií]a\\s+|the\\s+)?)?(?<num>\\d{1,2})(?:st|nd|rd|th)?\\s+(?:de\\s+|of\\s+)?${M}(?!\\p{L})${ANO}`, "giu"), new RegExp(`(?<![\\p{L}\\d])(?:${D},?\\s+)?${M}\\s+(?<num>\\d{1,2})(?:st|nd|rd|th)?${ANO}`, "giu")];

function fecha(texto: string, { hoy, nuevo }: Contexto): Fallo | undefined {
  for (const [m, mesDelante] of FECHAS.flatMap((re, i) => [...texto.matchAll(re)].map((x) => [x, i === 1] as const))) {
    const g = m.groups!, mes = cual(MESES, g.mes), num = Number(g.num), trozo = m[0].trim();
    const detras = texto.slice(m.index + m[0].length);
    if (mesDelante && /^\s*[%€$]/.test(detras)) continue; // «en febrero 30 % de descuento»
    if (!nuevo(trozo) || num < 1 || num > 31) continue;
    const ultimo = new Date(Date.UTC(Number(g.ano ?? 2028), mes + 1, 0)).getUTCDate(); // sin año, el 29 de febrero vale
    // «In June 31 people came» no es una fecha: detrás viene otra palabra. «El 31 de noviembre cerramos» sí lo es
    if (num > ultimo && !(mesDelante && /^\s+\p{Ll}/u.test(detras))) return { que: `pone una fecha que no existe: «${trozo}»`, hacer: `ese mes acaba el ${ultimo}: corrige el día` };
    if (num > ultimo || !g.dia) continue;
    const dice = cual(DIAS, g.dia), ingles = DIAS[1].some((d) => liso(d) === liso(g.dia));
    const es = (ano: number) => new Date(Date.UTC(ano, mes, num)).getUTCDay();
    const este = hoy.getFullYear();
    if (g.ano && es(Number(g.ano)) !== dice) return { que: `el día no cuadra: «${trozo}» cae en ${DIAS[ingles ? 1 : 0][es(Number(g.ano))]}`, hacer: "mira en el calendario cuál de los dos está mal, el día de la semana o la fecha" };
    if (!g.ano && ![este - 1, este, este + 1].some((a) => es(a) === dice)) return { que: `el día no cuadra: «${trozo}» no cae así en ningún año cercano`, hacer: "mira en el calendario cuál de los dos está mal, el día de la semana o la fecha" };
  }
}

// solo detrás de «a las», «de», «hasta», «at»…: «Salmo 119:89» y «ganaron 78:65» no son horas, ni «a 1:72», que es una escala
const HORA = /(?<!\p{L})(?:las|a|de|hasta|at|from|to|until|till)\s+(?!1:)(?:[01]?\d|2[0-4]):[6-9]\d(?![\d:])/iu;
const MAYUSCULAS = /(?:^|[\n.!?]\s*)(\p{Ll}\p{Lu}+(?:[ ,]+\p{Lu}+){2,})/u; // «vEN A VERNOS»
const BUSCADOR = /(?:^\s*|\]\()https?:\/\/(?:www\.)?(?:google|bing)\.[a-z.]{2,6}\/search\?\S*/i;
const DE_EJEMPLO = /(?:^\s*|\]\()(?:https?:\/\/|mailto:)?(?:[\w.+-]+@)?(?:www\.)?(?:example|ejemplo|tudominio|tuweb|yourdomain|yourwebsite)\.(?:com|es|org|net)(?:[/?#][^\s)]*)?(?:\s*$|\))/i;
const COMENTARIO = /\[(?!x\])([a-z]{1,2})\](?=[\s\S]*\n\s*\[\1\]\s*(\S[^\n]*))/;
const ARCHIVO = /^[\p{L}\d _().-]+\.(?:jpe?g|png|webp|gif|heic|pdf|docx?|mp4|mov)$/iu;
const ES_TITULO = /(?:^|[\s_-])(?:title|t[ií]tulo|titular|headline|heading|encabezado|name|nombre)$/i;
const SIN_ESPACIOS = /(?<![\p{L}\p{N}#@_/.-])\p{Script=Latin}\p{Ll}{24,}(?![\p{L}\p{N}@_/-]|\.\p{L})/u; // ni correos ni «mirestaurante.es»
const PALABRA_LARGA = /(?<![\p{L}\p{N}#@_/.-])\p{Script=Latin}\p{Ll}{19,}(?![\p{L}\p{N}_/-])/u; // alemán, neerlandés… las tienen de verdad
const PARTIDA = /\p{L}{2,}- (?!(?:y|e|o|u|ni|de|la|el|los|que|en|con|and|or|to|the|of|og|och|und|oder|et|ou)(?!\p{L}))\p{Ll}{2,}/gu; // «pre- y posparto» está bien

/** El trozo desde un paréntesis que se abre y no se cierra. Fuera, los enlaces, las caritas y el chino, que los deja abiertos a modo de broma. */
function abierto(texto: string): string | undefined {
  if (/\p{Script=Han}/u.test(texto)) return undefined;
  for (const parrafo of texto.replace(/（/g, "(").replace(/）/g, ")").replace(/\]\((?:[^()\n]|\([^()\s]*\))*\)|https?:[^\s()]*|[:;=]-?[()]/g, " ").split(/\n\s*\n/)) {
    const abiertos: number[] = [];
    let sueltos = 0;
    [...parrafo].forEach((l, i) => (l === "(" ? abiertos.push(i) : l === ")" && abiertos.pop() === undefined && sueltos++));
    if (abiertos.length === 1 && !sueltos) return [...parrafo].slice(abiertos[0]).join("").replace(/\s+/g, " ").slice(0, 40);
  }
}

function mirar(texto: string, titulo: boolean, x: Contexto, antes: string[]): Fallo | undefined {
  const hay = (re: RegExp) => {
    // el primero que sea nuevo: uno que ya estaba no puede tapar a otro
    return [...texto.matchAll(new RegExp(re, `${re.flags}g`))].find((m) => x.nuevo(m[1] ?? m[0]));
  };
  const f = fecha(texto, x);
  if (f) return f;
  let m: RegExpMatchArray | undefined;
  if ((m = hay(HORA))) return { que: `pone una hora que no existe: «${m[0]}»`, hacer: "los minutos van del 00 al 59: corrígela" };
  if (titulo && ARCHIVO.test(texto.trim()) && x.nuevo(texto.trim())) return { que: `es el nombre de un archivo en el sitio del título: «${texto.trim().slice(0, 40)}»`, hacer: "escribe el título de verdad" };
  if ((m = hay(BUSCADOR))) return { que: "el enlace va a una búsqueda de Google, no a la página", hacer: "abre la página que quieres enseñar y copia su dirección" };
  if ((m = hay(DE_EJEMPLO))) return { que: `lleva una dirección de ejemplo: «${m[0].replace("](", "").trim().slice(0, 40)}»`, hacer: "pon la dirección de verdad, o borra el enlace" };
  if ((m = texto.match(COMENTARIO) ?? undefined) && x.nuevo(m[2])) return { que: `lleva un comentario de Google Docs: «${m[2].slice(0, 40)}»`, hacer: `borra el comentario y las marcas «[${m[1]}]»` };
  if ((m = hay(MAYUSCULAS)) && m[1].replace(/[^\p{Lu}]/gu, "").length >= 10) return { que: `parece escrito con el bloqueo de mayúsculas puesto: «${m[1].slice(0, 30)}»`, hacer: "quita el bloqueo y vuelve a escribirlo" };
  if ((m = hay(SIN_ESPACIOS)) && !PALABRA_LARGA.test(x.web)) return { que: `hay palabras juntas, sin espacios: «${m[0].slice(0, 30)}»`, hacer: "separa las palabras" };
  // «la obra- contempla -dice él-»: un guion usado como raya
  const sinRayas = texto.split(/\n\s*\n/).filter((p) => !/ -\p{L}/u.test(p)).join("\n\n");
  const partidas = [...new Set(sinRayas.match(PARTIDA) ?? [])].filter(x.nuevo);
  if (partidas.length > 1) return { que: `hay palabras partidas, como al copiar de un PDF: «${partidas[0]}»`, hacer: "junta esas palabras y quita el guion" };
  const p = abierto(texto);
  // el trozo sale sin enlaces ni saltos de línea: hay que buscarlo igual en lo de antes
  if (p && x.nuevo(p) && !antes.some((t) => abierto(t) === p)) return { que: `se abre un paréntesis que no se cierra: «${p}»`, hacer: "cierra el paréntesis, y mira si se ha borrado algo más" };
}

/** `publicado`: los datos de la web tal como están publicados. */
export function avisosDeImposibles(cambios: Cambio[], publicado: string, hoy = new Date()): Aviso[] {
  return cambios.flatMap((c): Aviso[] => {
    const di = (f: Fallo): Aviso[] => [{ grave: false, donde: c.etiqueta, ...f }];
    // «15» que ahora es «1515»: con una sola cifra puede ser verdad
    if (typeof c.antes === "number" && typeof c.despues === "number" && c.antes >= 10 && String(c.despues) === `${c.antes}`.repeat(2)) return di({ que: `parece escrito dos veces: antes ponía ${c.antes} y ahora ${c.despues}`, hacer: "borra una de las dos" });
    const antes = [c.antes].flat().filter((t): t is string => typeof t === "string"), suyo = antes.join("\n");
    const titulo = ES_TITULO.test(c.def?.name ?? "") || ES_TITULO.test(c.def?.label ?? "");
    for (const t of [c.despues].flat()) {
      if (typeof t !== "string") continue;
      const f = mirar(sinEjemplos(t), titulo && !ARCHIVO.test(suyo), { web: publicado, hoy, nuevo: (x) => !suyo.includes(x) && !publicado.includes(x) }, antes.map(sinEjemplos));
      if (f) return di(f);
    }
    return [];
  });
}
