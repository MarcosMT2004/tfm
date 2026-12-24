// Despistes al escribir (22-12, medida en webs que el Guardián no conocía). No rompen nada: la web se publica igual
// de bien con «XXXX PONER AQUÍ EL HORARIO», con el saludo de la IA o con el mismo párrafo dos veces, y por eso nadie
// avisa. Se miran con reglas sencillas, sin IA, y solo en lo que el cliente acaba de escribir. Ante la duda, se calla:
// un aviso falso hace que deje de leer los buenos.
// Unos pocos frenan (23-12): los que nadie publicaría queriendo y no han saltado en ningún cambio normal de las 30 webs
// de trabajo (relleno, teclas al azar, notas sin quitar, la frase de la IA, letras estropeadas…). Los demás solo avisan.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import type { CampoPanel } from "../cliente-torpe/panel.js";
import type { Aviso } from "./comprobaciones.js";
import { sinEjemplos } from "./raros.js";

interface CambioTexto {
  etiqueta: string;
  antes: any;
  despues: any;
  def?: CampoPanel;
}
interface Despiste {
  que: string;
  hacer: string;
  grave?: boolean;
}

const liso = (t: string) => t.replace(/\s+/g, " ").trim();

const RELLENO = /lorem ipsum|dolor sit amet|\btexto de (?:ejemplo|relleno|muestra)\b|\b(?:sustituye|reemplaza|cambia) este texto\b|\b(?:escribe|pon) aqu[ií] (?:tu|el|un) texto\b|\bplaceholder text\b|\breplace this (?:text|with)\b|\b(?:your|add your) (?:text|content) here\b/i;
/** Todo el campo es esto: lo que se teclea para ver si funciona. */
const TECLADO = /^(?:(?:asdf\w*|qwer\w*|prueba|probando|test|testing|x{2,}|a{3,})[\s\d.!]*)+$/i;
const TECLAS_AL_AZAR = /asdf|qwer/i; // «Test» puede ser un título; esto, no
// «XXX aniversario» es un treinta: por eso son cuatro equis o más. Entre corchetes, los huecos de una plantilla
const NOTA = /(?<!\p{L})x{4,}(?!\p{L})|\((?:pendiente|faltan?|revisar|preguntar|todo|tbd|tbc|check|missing)\s*:[^)]*\)|\[(?:tu|your|nombre|name|insert\w*|empresa|company|direcci[oó]n|address|tel[eé]fono|phone|fecha|date)\b[^\]\n]{0,40}\](?!\()/iu;
// estas, solo en mayúsculas («poner aquí» es una frase normal) y TODO, solo al empezar («lo tenemos TODO: …»)
const NOTA_EN_MAYUSCULAS = /(?:^|[.\n]\s*)TODO:|\b(?:FIXME|TBD|TBC|PDTE)\b|\b(?:PONER|AÑADIR|ESCRIBIR|METER|ADD|INSERT|PUT)\b[^.\n]{0,30}\b(?:AQU[IÍ]|HERE)(?!\p{L})/u;
// «[Name]» también lo escribe un periodista en una cita, y «TODO: calamares y pulpo» es una carta: avisan, pero no frenan
const PLANTILLA = /^(?:\[|[.\s]*TODO:|TB[DC]$)/; // y TBD también son siglas («trunk-based development»)
const BORRADOR = /(?:^|[\n(\[])\s*(?:BORRADOR|DRAFT)\s*(?:[.,:;)\]–-]|$)/;
// como orden suelta: «La familia nos pidió no publicar su nombre» es una frase normal
const NO_PUBLICAR = /(?:^|[.,:;\n(\[])\s*(?:no publicar|do not publish)(?=\s*(?:[.,:;!)\]\n]|$|todav|a[uú]n\b|hasta|yet))/i;
// «[12/12/26, 18:45:02] Ana: …» (iPhone) y «12/12/26, 18:45 - Ana: …» (Android)
const WHATSAPP = /(?:^|\n)\s*(?:\[\d{1,2}[/.]\d{1,2}[/.]\d{2,4},? \d{1,2}:\d{2}[^\]\n]{0,8}\]|\d{1,2}\/\d{1,2}\/\d{2,4},? \d{1,2}:\d{2}[^\n-]{0,6} -) [^:\n]{1,40}:/;
const USUARIO_Y_CLAVE = /\b(?:usuario|user(?:name)?|login)\s*[:=]\s*\S+[\s,;/|-]*(?:(?:y|and)\s+)?(?:contrase[ñn]a|clave|password|pass)\s*[:=]\s*\S+/i;
/** «ma?ana», «it?s»: una interrogación en mitad de una palabra es una tilde o un apóstrofo perdido. Fuera, las direcciones («?id=3»). */
const TILDE_PERDIDA = /\p{L}+\?\p{Ll}+/u;
const sinDirecciones = (t: string) => t.replace(/\]\([^)]*\)|\S*[/=@]\S*|`[^`]*`/g, " ");
const IA_SALUDO = /^\W*(?:(?:claro|por supuesto|desde luego|perfecto|sure|certainly|of course|absolutely)\s*[!.,:]|here(?:['’]s| is| are)\b|aqu[ií] (?:tienes|va)\b)(?![^\n:]*\b(?:nuestr[ao]s?|our|my)\b)[^\n:]{0,90}\b(?:versi[oó]n|texto|borrador|descripci[oó]n|p[aá]rrafo|version|draft|text|rewrite|description|paragraph)\b[^\n:]{0,60}:/i;
const IA_DESPEDIDA = /¿(?:quieres|te gustar[ií]a) que (?:lo|la|los|las) (?:haga|escriba|adapte|acorte|alargue|cambie|traduzca|ajuste|reescriba|convierta)|let me know if you(?:['’]d| would) like (?:me to|any (?:changes|adjustments))|would you like me to (?:make|adjust|rewrite|shorten|change|translate)|como (?:modelo de lenguaje|inteligencia artificial),|as an ai (?:language )?model|contentReference\[oaicite|\bturn\d+search\d+\b/i;
// Solo frena si habla del texto en sí («tu texto», «más corto») o lleva las marcas de la IA: «¿Quieres que la adapte a tu casa?» lo dice un carpintero
const IA_SEGURO = /\b(?:tu|del|your|the|este|this) (?:texto|text|p[aá]rrafo|paragraph)\b|\b(?:tono|tone|shorter|more formal)\b|m[aá]s (?:corto|formal|cercano|breve)|oaicite|turn\d+search|modelo de lenguaje|language model/i;
// una tilde leída con otro alfabeto: «Ã³» era «ó», «â€™» era «’»; el rombo es una letra perdida
const LETRAS_ROTAS = /Ã[\u0080-\u00AA\u00AC-\u00BA\u00BC-\u00BF]|Â[\u00A0-\u00AA\u00AC-\u00BA]|â€|\uFFFD/;
export const DE_SU_ORDENADOR = /\b[A-Z]:\\[\w.]|\bfile:\/\/|\bhttps?:\/\/(?:localhost|127\.0\.0\.1|192\.168\.\d+\.\d+)\b/i;
/** … y es a donde va un enlace o una foto (en un texto de informática, nombrar «http://localhost» es normal). */
const ENLACE_DE_SU_ORDENADOR = /(?:^\s*|\]\()(?:[A-Z]:\\|file:\/\/|https?:\/\/(?:localhost|127\.0\.0\.1|192\.168\.))\S*\s*(?:$|\))/i;
/** Un texto no acaba así: detrás tenía que venir algo. */
const ACABA_A_MEDIAS = /(?:\s(?:y|e|de|del|el|los|las|un|una|con|para|and|or|the|an|of)|,)$/i;

// Restos de copiar de un correo o de dejarlo sin terminar (medida del 23-12)
const PRECIO_SIN_PONER = /(?<![\p{L}\d])x{2,3}(?:[.,]x{2})?\s*(?:€|euros?(?!\p{L}))|[$£€]\s*x{2,3}(?!\p{L})/iu;
// «Aquí va una foto del local:» puede ir encima de la foto: avisa, pero no frena
const HUECO_DE_FOTO = /\b(?:aqu[ií] (?:va|ir[ií]a|ir[aá]) (?:una |la )(?:foto|imagen)|(?:photo|picture|image)\b[^.\n]{0,30} goes here|insert (?:a |the )?(?:photo|picture|image) here)(?!\p{L})/iu;
const FIRMA_DEL_MOVIL = /(?:^|\n)\s*(?:enviado desde (?:mi (?:iphone|ipad|m[oó]vil|samsung|xiaomi|huawei|tel[eé]fono)|outlook)|sent from (?:my (?:iphone|ipad|phone|samsung|mobile|android)|outlook))[^\n]{0,30}(?=\n|$)/i;
// «El mar, 1 dic 2026 a las 10:12, Ana escribió:»: con hora, para no tomar por un correo la carta de un escritor
const CABECERA_DE_CORREO = /(?:^|\n)\s*(?:el|on)\b[^\n]{0,60}\d{1,2}:\d{2}[^\n]{0,80}\b(?:escribi[oó]|wrote):/i;
/** Un salto de línea escrito con sus letras («cerrado\\nMartes»); fuera, las rutas de Windows («D:\\nuevo»). */
const SALTO_ESCRITO = /(?<![A-Za-z]:[^\s]*)\\n(?=[\p{Lu}¿¡\d•-]|\\n)/u;
const TECLA_PULSADA = /^(\p{L})\1{6,}$/u;
const DE_WORD = /<!--\[if [^\]]*mso[^\]]*\]>|<o:p>|\bmso-[a-z-]+:/i;
/** La dirección de editar un documento de Google: a quien no tiene permiso le pide que lo solicite. La del botón Compartir acaba en «usp=sharing». */
const GOOGLE_EDITAR = /https?:\/\/docs\.google\.com\/(?:document|spreadsheets|presentation|forms)\/d\/(?!e\/)[\w-]+\/edit(?!\S*usp=sharing)\S*/i;

/** El trozo que se repite si el texto está pegado dos veces, entero o un párrafo dentro de él. */
function repetido(texto: string, antes: string): string | undefined {
  const t = texto.trim();
  // entero: la mitad de delante es igual que la de detrás (con un espacio o un salto en medio, o pegadas)
  const mitad = Math.floor(t.length / 2);
  for (let n = mitad; n >= Math.max(3, mitad - 2); n--) {
    const uno = t.slice(0, n).trim();
    // «Bora Bora» está bien: si es corto, solo se dice cuando es justo lo que ponía antes
    if (uno && uno === t.slice(t.length - n).trim() && !t.slice(n, t.length - n).trim() && (uno.length >= 12 || uno === antes.trim())) return uno;
  }
  const parrafos = (x: string) => x.split(/\n\s*\n|\r\n\s*\r\n/).map(liso).filter((p) => p.length >= 60);
  const veces = (l: string[], p: string) => l.filter((q) => q === p).length;
  const ahora = parrafos(texto), viejos = parrafos(antes);
  return ahora.find((p) => veces(ahora, p) > 1 && veces(viejos, p) < veces(ahora, p));
}

/** ¿Se ha quedado cortado? O es el texto de antes parado en mitad de una palabra, o acaba en «y», «de»… */
function cortado(texto: string, antes: string): boolean {
  const t = texto.trimEnd(), a = antes.trimEnd();
  const enMedio = t.length >= 20 && a.startsWith(t) && /\p{L}$/u.test(t) && /^\p{L}/u.test(a.slice(t.length));
  return enMedio || (t.split(/\s+/).length >= 8 && ACABA_A_MEDIAS.test(t) && !ACABA_A_MEDIAS.test(a));
}

function queLePasa(texto: string, antes: string, ya: (trozo: string) => boolean): Despiste | undefined {
  const hay = (re: RegExp) => {
    const m = texto.match(re)?.[0];
    return m && !ya(m) ? liso(m).slice(0, 60) : undefined;
  };
  const corta = "bórralo o escribe el texto de verdad, y guarda otra vez";
  let m: string | undefined;
  if ((m = hay(RELLENO))) return { grave: true, que: `lleva un texto de relleno («${m}…») que se va a leer en la web`, hacer: corta };
  if (TECLADO.test(texto.trim()) && !TECLA_PULSADA.test(texto.trim()) && !ya(texto.trim())) return { grave: TECLAS_AL_AZAR.test(texto), que: `parece una prueba («${liso(texto).slice(0, 30)}») y se va a leer en la web`, hacer: corta };
  if ((m = hay(NOTA) ?? hay(NOTA_EN_MAYUSCULAS))) return { grave: !PLANTILLA.test(m), que: `parece que se ha quedado una nota sin quitar: «${m}»`, hacer: "complétala o bórrala, y guarda otra vez" };
  if ((m = hay(IA_SALUDO) ?? hay(IA_DESPEDIDA))) return { grave: IA_SEGURO.test(texto), que: `parece copiado de una inteligencia artificial con su frase y todo: «${m}…»`, hacer: "borra esa frase y deja solo tu texto" };
  if ((m = hay(LETRAS_ROTAS))) {
    const i = texto.search(LETRAS_ROTAS);
    return { grave: true, que: `tiene letras estropeadas al pegar: «${liso(texto.slice(Math.max(0, i - 12), i + 14))}»`, hacer: "vuelve a escribir esas palabras a mano" };
  }
  if ((m = hay(BORRADOR) ?? hay(NO_PUBLICAR))) return { grave: true, que: `lleva escrito que es un borrador («${m}»)`, hacer: "si ya está listo, borra esa frase; si no, espera a terminarlo para guardarlo" };
  if ((m = hay(WHATSAPP))) return { grave: true, que: `está copiado de WhatsApp con la hora y el nombre de quien lo mandó: «${m}»`, hacer: "borra ese trozo y deja solo el texto" };
  // el wifi de los clientes sí se dice, pero solo cuenta si está en el mismo párrafo
  if (hay(USUARIO_Y_CLAVE) && texto.split(/\n\s*\n/).some((p) => USUARIO_Y_CLAVE.test(p) && !/wi-?fi/i.test(p))) return { grave: true, que: "lleva un usuario y su contraseña: los va a poder leer cualquiera", hacer: "bórralos de la web y, si han llegado a publicarse, cambia la contraseña" };
  if ((m = hay(PRECIO_SIN_PONER))) return { grave: true, que: `se ha quedado un precio sin poner: «${m}»`, hacer: "escribe el precio de verdad, y guarda otra vez" };
  if ((m = hay(FIRMA_DEL_MOVIL))) return { grave: true, que: `lleva la firma del móvil de un correo: «${m}»`, hacer: "borra esa línea y guarda otra vez" };
  if ((m = hay(CABECERA_DE_CORREO))) return { grave: true, que: `está copiado de un correo con el nombre y la hora de quien lo mandó: «${m}»`, hacer: "borra esa línea y deja solo el texto" };
  if (TECLA_PULSADA.test(texto.trim()) && !ya(texto.trim())) return { grave: true, que: `parece una tecla que se ha quedado pulsada («${texto.trim().slice(0, 12)}»)`, hacer: corta };
  if ((m = hay(HUECO_DE_FOTO))) return { que: `dice dónde iba una foto: «${m}»`, hacer: "pon la foto y borra esa frase; si la foto ya está justo debajo, no hace falta nada" };
  if ((m = hay(DE_WORD))) return { que: `lleva código escondido de Word («${m.slice(0, 30)}»), que puede tapar lo que viene detrás`, hacer: "copia otra vez el texto y pégalo sin formato (Ctrl + Mayúsculas + V)" };
  if ((m = hay(GOOGLE_EDITAR))) return { que: "lleva el enlace de editar un documento de Google: quien no tenga permiso no podrá abrirlo", hacer: "en Google, pulsa Compartir, elige «Cualquier persona con el enlace» y copia ese enlace" };
  if ((m = texto.replace(/`[^`]*`/g, " ").match(SALTO_ESCRITO)?.[0]) && !ya(m)) return { que: "tiene los saltos de línea escritos con letras («\\n»), y así se van a leer", hacer: "borra cada «\\n» y pulsa Intro en su lugar" };
  if ((m = sinDirecciones(texto).match(TILDE_PERDIDA)?.[0]) && !ya(m)) return { que: `parece que ha perdido una tilde o un apóstrofo al pegar: «${m}»`, hacer: "vuelve a escribir esas palabras a mano" };
  if ((m = hay(DE_SU_ORDENADOR))) return { grave: ENLACE_DE_SU_ORDENADOR.test(texto), que: "lleva una dirección que solo funciona en tu ordenador: a los demás no les abrirá nada", hacer: "sube el archivo desde el panel, o copia la dirección de la página ya publicada" };
  if ((m = repetido(texto, antes)) && !ya(texto.trim())) return { que: `está pegado dos veces: «${m.slice(0, 50)}${m.length > 50 ? "…" : ""}»`, hacer: "borra una de las dos" };
  if (cortado(texto, antes)) return { que: `parece cortado: acaba en «…${liso(texto).slice(-30)}»`, hacer: "termina la frase; si has borrado algo sin querer, recupéralo desde el historial" };
  return undefined;
}

/** «publicado»: los datos de la web tal como están publicados; lo que ya salía ahí no es de este cambio. */
export function avisosDeDespistes(cambios: CambioTexto[], publicado: string): Aviso[] {
  const yaPublicado = liso(publicado);
  return cambios.flatMap((c) => {
    const fecha = anoRaro(c) ?? tituloRaro(c);
    if (fecha) return [{ grave: false, donde: c.etiqueta, ...fecha }];
    // una lista de textos (los párrafos, el horario) llega entera: se mira cada uno
    const suyo = [c.antes].flat().filter((t) => typeof t === "string").join("\n");
    for (const escrito of [c.despues].flat()) {
      if (typeof escrito !== "string") continue;
      const t = escrito.replace(/```[\s\S]*?```/g, " "); // un ejemplo de programación entero no es un despiste
      if (!t.trim()) continue;
      const p = queLePasa(t, typeof c.antes === "string" ? c.antes : "", (trozo) => suyo.includes(trozo) || yaPublicado.includes(liso(trozo)));
      if (p) return [{ grave: false, donde: c.etiqueta, ...p }];
    }
    return [];
  });
}

/** Una fecha con el año bailado: 2062 en vez de 2026. */
function anoRaro(c: CambioTexto): { que: string; hacer: string } | undefined {
  const iso = (v: any) => (v instanceof Date && !isNaN(v.getTime()) ? v.toISOString() : typeof v === "string" ? v : "");
  const ano = (v: any) => Number(iso(v).match(/^(\d{4})-\d{2}-\d{2}/)?.[1] ?? NaN);
  const [a, d, hoy] = [ano(c.antes), ano(c.despues), new Date().getFullYear()];
  // 1926 existe, pero no si antes ponía 2026: un salto de 80 años o más en algo reciente son dos cifras bailadas
  const salto = a >= hoy - 40 && Math.abs(a - d) >= 80;
  if (isNaN(d) || a === d || (d <= hoy + 10 && d >= 1800 && !salto)) return undefined;
  return { que: `pone el año ${String(d).padStart(4, "0")}`, hacer: "mira si has bailado dos cifras; si es a propósito, no hace falta nada" };
}

const ES_TITULO = /(?:^|[\s_-])(?:title|t[ií]tulo|titular|headline|heading|encabezado|name|nombre)$/i;
const SOLO_ENLACE = /^https?:\/\/\S+$/i;

/** En el campo del título ha caído otra cosa: un enlace o un párrafo entero. */
function tituloRaro(c: CambioTexto): { que: string; hacer: string } | undefined {
  if (!(ES_TITULO.test(c.def?.name ?? "") || ES_TITULO.test(c.def?.label ?? "")) || typeof c.despues !== "string") return undefined;
  const [a, d] = [String(c.antes ?? "").trim(), c.despues.trim()];
  if (SOLO_ENLACE.test(d) && !SOLO_ENLACE.test(a)) return { que: `es una dirección de internet en el sitio del título: «${d.slice(0, 40)}»`, hacer: "escribe el título; el enlace va en su propio campo o dentro del texto" };
  if (d.length > 150 && a.length <= 100) return { que: `es muy largo para un título (${d.length} letras)`, hacer: "deja una frase corta y pasa lo demás al texto" };
  return undefined;
}

// Lo que se escribe en Markdown para dar formato. Si el campo no lo admite, el visitante lee los asteriscos.
// Y las letras escritas en código («Ma&ntilde;ana»), que solo se convierten si el campo admite HTML.
const MARCAS = /\*\*[^*\n]+\*\*|^#{1,6} +\S.*|\[[^\]\n]+\]\([^)\s]+\)|\S*&(?:[a-z]{2,8}|#\d{2,5});/gim;

/** Marcas de formato que se ven tal cual en la página («**Oferta**», «## Carta»). */
export function avisosDeMarcasALaVista(cambios: CambioTexto[], textoDeLaWeb: string): Aviso[] {
  const web = liso(textoDeLaWeb);
  return cambios.flatMap((c) => {
    if (typeof c.despues !== "string") return [];
    const suyo = liso(String(c.antes ?? ""));
    const m = [...sinEjemplos(c.despues).matchAll(MARCAS)].map((x) => liso(x[0])).find((x) => !suyo.includes(x) && web.includes(x));
    if (m && /&[a-z\d#]+;$/i.test(m)) return [{ grave: false, donde: c.etiqueta, que: `tiene letras escritas en código, y así se van a leer: «${m.slice(0, 40)}»`, hacer: "vuelve a escribir esa palabra a mano, con su tilde o su signo" }];
    return m ? [{ grave: false, donde: c.etiqueta, que: `los signos de formato se van a leer tal cual en la web: «${m.slice(0, 40)}»`, hacer: "en este campo no se puede poner negrita, títulos ni enlaces: quita los asteriscos, almohadillas o corchetes" }] : [];
  });
}

/** Todas las direcciones que abren algo en la web generada: «», «carta», «carta/index.html», «docs/menu.pdf»… */
export function rutasDeLaWeb(dir: string): Set<string> {
  const rutas = new Set<string>();
  const recorrer = (d: string) => {
    if (!existsSync(d)) return;
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (e.name === "node_modules" || e.name === ".git") continue;
      const r = join(d, e.name);
      if (e.isDirectory()) {
        recorrer(r);
        continue;
      }
      const rel = relative(dir, r).replaceAll("\\", "/");
      rutas.add(rel);
      // /carta/ abre carta/index.html, y /carta también puede abrir carta.html
      if (rel.endsWith(".html")) rutas.add(rel.replace(/(^|\/)index\.html$|\.html$/, "").replace(/\/$/, ""));
    }
  };
  recorrer(dir);
  // direcciones que el alojamiento manda a otra («/menu /carta 301»): también abren algo
  if (rutas.has("_redirects")) for (const l of readFileSync(join(dir, "_redirects"), "utf-8").split("\n")) if (l.startsWith("/")) rutas.add(l.split(/\s/)[0].replace(/^\/+|\/+$/g, ""));
  return rutas;
}

const enlacesDe = (html: string) => [...html.matchAll(/<a\b[^>]*?\shref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)].map((m) => (m[1] ?? m[2] ?? m[3]).replace(/&amp;/g, "&").trim());

/** ¿Enlaza esta página a alguna de estas direcciones («/posts/tarta/»)? Vale también si la web vive en una subcarpeta. */
export function enlazaA(html: string, pagina: string, direcciones: string[]): boolean {
  const limpia = (d: string) => d.replace(/^\/+|\/+$|\.html$/g, "");
  const buscadas = direcciones.map(limpia).filter(Boolean);
  return enlacesDe(html).map((h) => rutaDe(h, pagina)).some((r) => !!r && buscadas.some((b) => `/${limpia(r)}`.endsWith(`/${b}`)));
}

/** A dónde va un enlace, desde la raíz y sin barras a los lados; undefined si sale de la web o no se puede leer. */
function rutaDe(href: string, pagina: string): string | undefined {
  if (!href || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#|\?)/i.test(href)) return undefined;
  try {
    const ruta = decodeURIComponent(new URL(href, `http://x/${pagina}`).pathname);
    return ruta.replace(/^\/+|\/+$/g, "");
  } catch {
    return undefined; // un «%» suelto: no se puede leer
  }
}

/**
 * Enlaces a páginas de la propia web que no existen. Se miran en la web ya generada, que es donde se sabe a dónde van:
 * los que ha puesto este cambio y los que iban a una página que ha desaparecido con él. «existe» recibe la ruta sin barras a los lados («carta/vinos»; «» es la portada).
 */
export function avisosDeEnlacesPerdidos(cambios: CambioTexto[], paginas: Map<string, string>, existe: (ruta: string) => boolean, antes = new Set<string>()): Aviso[] {
  const avisos: Aviso[] = [];
  const suyos = new Map<string, boolean>(); // enlace → si se encuentra
  const huerfanas = new Map<string, string>(); // página que ha desaparecido → una que todavía la enlaza
  const deDentro = [...paginas].flatMap(([pagina, html]) => enlacesDe(html).map((href) => ({ pagina, href, ruta: rutaDe(href, pagina) }))).filter((e): e is { pagina: string; href: string; ruta: string } => e.ruta !== undefined);
  // si la web vive en una subcarpeta («usuario.github.io/taller/»), sus enlaces empiezan por ella: hay que quitarla
  const abren = (sub: string) => deDentro.filter((e) => e.ruta.startsWith(sub) && e.ruta !== "" && existe(e.ruta.slice(sub.length))).length;
  const subcarpeta = ["", ...new Set(deDentro.map((e) => e.ruta.split("/")[0]).filter(Boolean).map((x) => `${x}/`))].sort((x, y) => abren(y) - abren(x))[0];
  if (!abren(subcarpeta)) return []; // no se encuentra ningún enlace de la web: no se sabe cómo van, y se calla
  for (const { pagina, href, ruta } of deDentro) {
    const limpia = `${ruta}/`.startsWith(subcarpeta) ? ruta.slice(subcarpeta.length) : ruta;
    const esta = ruta === "" || ((subcarpeta === "" || limpia !== ruta) && existe(limpia)); // en una subcarpeta, «/carta» a secas se sale de la web
    if (!esta && !existe(limpia) && antes.has(limpia)) huerfanas.set(limpia, pagina);
    suyos.set(href, (suyos.get(href) ?? false) || esta);
  }
  for (const [ruta, pagina] of huerfanas)
    avisos.push({ grave: false, donde: `Página «/${ruta}»`, general: true, que: `ya no existe, pero «/${pagina.replace(/index\.html$/, "")}» todavía la enlaza: quien pulse verá un error`, hacer: "quita también ese enlace, o avisa a quien te lleva la web si está en el menú" });
  for (const [href, esta] of suyos) {
    if (esta) continue;
    const c = cambios.find((x) => typeof x.despues === "string" && x.despues.includes(href) && !String(x.antes ?? "").includes(href));
    if (!c) continue;
    const deFuera = /^[\w-]+(?:\.[\w-]+)+(?:\/|$)/.test(href) && !/\.(?:html?|pdf|jpe?g|png)$/i.test(href);
    avisos.push({
      grave: false,
      donde: c.etiqueta,
      que: `el enlace «${href}» no lleva a ninguna página de la web`,
      hacer: deFuera ? `si es de otra web, ponle delante https:// («https://${href.slice(0, 40)}»)` : "abre esa página en la web, copia su dirección y pégala en el enlace",
    });
  }
  return avisos;
}

export interface EntradaMirada {
  etiqueta: string; // «Noticias «feria»»
  campos: CampoPanel[];
  datos: any;
  antes?: any; // sin esto, es una entrada nueva
  hermanas: { nombre: string; datos: any }[]; // las demás de su colección, publicadas
  nuevas?: { nombre: string; datos: any }[]; // y las que siguen sin publicar, si van antes que esta (así se avisa de una sola)
}

const TEXTOS = ["string", "text", "rich-text", "markdown", "code"];
const vacio = (v: any) => v === undefined || v === null || (typeof v === "string" && !v.trim()) || (Array.isArray(v) && !v.length);

/** Entradas y listas a medias: repetidas, con el texto de otra, sin texto, vaciadas o con un elemento en blanco. */
export function avisosDeEntradas(entradas: EntradaMirada[]): Aviso[] {
  return entradas.flatMap((e) => (e.antes === undefined ? nueva(e) : listas(e.campos, e.antes, e.datos, e.etiqueta)));
}

function nueva(e: EntradaMirada): Aviso[] {
  const nombre = (c: CampoPanel) => c.label || c.name;
  const cuentan = e.campos.filter((c) => TEXTOS.includes(c.type) && !(c as any).hidden && !c.list);
  // igual en todo menos en la fecha: se ha guardado dos veces, o se ha duplicado y no se ha cambiado nada
  const gemela = [...e.hermanas, ...(e.nuevas ?? [])].find((h) => cuentan.length && cuentan.every((c) => String(h.datos?.[c.name] ?? "").trim() === String(e.datos?.[c.name] ?? "").trim()));
  if (gemela) return [{ grave: false, donde: e.etiqueta, que: `es igual que «${gemela.nombre}»: saldrá dos veces en la web`, hacer: "si la has duplicado para cambiarla, cámbiala; si no, borra una de las dos" }];
  const avisos: Aviso[] = [];
  for (const c of cuentan) {
    const v = e.datos?.[c.name];
    // el nombre que se le pone al duplicar: «Taller (copia)», «Workshop copy 2»
    const sinCopia = typeof v === "string" ? v.replace(/[\s([-]+(?:copia|copy)\s*\d*[)\]]?\s*$/i, "") : v;
    const original = sinCopia && sinCopia !== v && e.hermanas.find((h) => String(h.datos?.[c.name] ?? "").trim() === String(sinCopia).trim());
    if (original) return [{ grave: false, donde: e.etiqueta, que: `«${nombre(c)}» dice que es una copia de «${original.nombre}»: «${liso(String(v)).slice(0, 60)}»`, hacer: "ponle su título y su texto, o bórrala si no la querías publicar" }];
    const suyos = e.hermanas.map((h) => h.datos?.[c.name]);
    if (vacio(v)) {
      if (e.hermanas.length >= 2 && suyos.every((x) => !vacio(x))) avisos.push({ grave: false, donde: e.etiqueta, que: `«${nombre(c)}» está en blanco, y las demás lo tienen todas relleno`, hacer: "rellénalo antes de publicarla" });
      continue;
    }
    if (typeof v !== "string" || liso(v).length < 80) continue;
    const iguales = e.hermanas.filter((h) => typeof h.datos?.[c.name] === "string" && liso(h.datos[c.name]) === liso(v));
    if (iguales.length === 1) avisos.push({ grave: false, donde: `${e.etiqueta} › ${nombre(c)}`, que: `tiene el mismo texto que «${iguales[0].nombre}»`, hacer: "si la has duplicado, cambia también este texto; si es a propósito, no hace falta nada" });
  }
  return avisos;
}

function listas(campos: CampoPanel[], antes: any, datos: any, etiqueta: string): Aviso[] {
  const avisos: Aviso[] = [];
  for (const c of campos) {
    const [a, d] = [antes?.[c.name], datos?.[c.name]];
    const donde = `${etiqueta} › ${c.label || c.name}`;
    if (Array.isArray(a) && a.length >= 2 && vacio(d)) {
      avisos.push({ grave: false, donde, que: `la lista se ha quedado vacía (tenía ${a.length})`, hacer: "si no lo querías borrar todo, recupera la versión anterior desde el historial; si es a propósito, no hace falta nada" });
      continue;
    }
    // el último es igual que otro y antes no había ninguno repetido: se ha duplicado para cambiarlo y se ha quedado así
    const iguales = (l: any[]) => l.length - new Set(l.map((x) => JSON.stringify(x))).size;
    if (Array.isArray(a) && Array.isArray(d) && d.length > a.length && !iguales(a) && iguales(d) && !vacio(d.at(-1)))
      avisos.push({ grave: false, donde, que: "hay un elemento repetido: saldrá dos veces en la web", hacer: "cambia uno de los dos o bórralo" });
    if (c.type !== "object" || !c.fields) continue;
    if (Array.isArray(d)) {
      const textos = c.fields.filter((f) => TEXTOS.includes(f.type)).map((f) => f.name);
      const enBlanco = (x: any) => !!x && typeof x === "object" && textos.length > 0 && textos.every((n) => vacio(x[n]));
      if (Array.isArray(a) && d.length > a.length && !a.some(enBlanco)) d.forEach((x, i) => enBlanco(x) && avisos.push({ grave: false, donde: `${donde} (nº ${i + 1})`, que: "lo has añadido y está en blanco: en la web saldrá un hueco", hacer: "rellénalo o bórralo" }));
      d.forEach((x, i) => a?.[i] && avisos.push(...listas(c.fields!, a[i], x, `${donde} (nº ${i + 1})`)));
    } else avisos.push(...listas(c.fields, a, d, donde));
  }
  return avisos;
}
