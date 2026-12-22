// Ronda 9, función 2: la mudanza. Al cambiar la web vieja de un cliente por una nueva, las direcciones de antes
// dejan de existir: se pierden los enlaces de Google, de WhatsApp y de las redes. Aquí se recorren las dos
// webs, se busca qué página nueva corresponde a cada vieja y se escriben las redirecciones.
//
//   npx tsx src/mudanza/mudanza.ts --vieja https://bar-pepe.com --nueva https://bar-pepe.pages.dev --salida mudanza.json [--archivo]
//
// Solo lee: pide las páginas como un visitante, de cuatro en cuatro y 200 como mucho.
import { writeFileSync } from "node:fs";
import { enlacesInternos, paginasDelSitemap } from "../vigilar/vigilar.js";

const MAXIMO = 200;
const NO_ES_PAGINA = /\.(jpe?g|png|webp|gif|svg|avif|ico|pdf|zip|docx?|xlsx?|css|js|xml|json|txt|mp4|mp3|woff2?)$|\/(feed|wp-json|wp-admin|wp-content|wp-login\.php|cdn-cgi)(\/|$)/i;

export interface PaginaWeb {
  ruta: string;
  titulo: string;
  texto: string;
}
export interface Casada {
  de: string;
  titulo: string;
  a?: string;
  /** igual: la dirección sigue existiendo. seguro y dudoso: hay que redirigir. ninguna: no se ha encontrado. */
  seguridad: "igual" | "seguro" | "dudoso" | "ninguna";
}
type Pedir = (url: string) => Promise<Response | undefined>;
const pedirWeb: Pedir = (url) => fetch(url, { redirect: "follow", signal: AbortSignal.timeout(20_000), headers: { "User-Agent": "Mozilla/5.0 (mudanza de la web)" } }).catch(() => undefined);

const entidades = (t: string) => t.replace(/&(amp|lt|gt|quot|#0?39|nbsp|#(\d+));/g, (_x, e, n) => (n && e !== "#39" && e !== "#039" ? String.fromCodePoint(Number(n)) : ({ amp: "&", lt: "<", gt: ">", quot: '"', nbsp: " " } as Record<string, string>)[e] ?? "'"));
const limpio = (t: string) => entidades(t.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

export function leerPagina(ruta: string, html: string): PaginaWeb {
  const sin = html.replace(/<(script|style|noscript|svg)\b[^]*?<\/\1>/gi, " ");
  return { ruta, titulo: limpio(sin.match(/<title[^>]*>([^]*?)<\/title>/i)?.[1] ?? ""), texto: limpio(sin.replace(/<title[^]*?<\/title>/i, "")).slice(0, 20_000) };
}

/** Todas las páginas de una web: las del sitemap y las que se encuentran siguiendo los enlaces. */
export async function recorrer(direccion: string, decir: (t: string) => void = () => {}, pedir: Pedir = pedirWeb): Promise<PaginaWeb[]> {
  const inicio = new URL(direccion);
  const clave = (u: string) => new URL(u).pathname;
  const vale = (u: string) => !new URL(u).search && !NO_ES_PAGINA.test(clave(u));
  const mapa = await pedir(new URL("/sitemap.xml", inicio).href);
  let xml = mapa?.ok ? await mapa.text() : "";
  // el de WordPress es un índice que lleva a otros
  if (/<sitemapindex/i.test(xml)) xml = (await Promise.all([...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].slice(0, 20).map(async (m) => (await pedir(m[1]))?.text().catch(() => "") ?? ""))).join("\n");
  const cola = [inicio.href, ...paginasDelSitemap(xml, inicio.href, MAXIMO)].filter(vale);
  const vistas = new Set<string>();
  const salida = new Map<string, PaginaWeb>();
  while (cola.length && salida.size < MAXIMO) {
    const tanda: string[] = [];
    while (cola.length && tanda.length < 4) {
      const u = cola.shift()!;
      if (!vistas.has(clave(u))) tanda.push(u), vistas.add(clave(u));
    }
    await Promise.all(
      tanda.map(async (u) => {
        const r = await pedir(u);
        if (!r?.ok || !/html/i.test(r.headers.get("content-type") ?? "html")) return;
        const html = await r.text();
        salida.set(clave(u), leerPagina(clave(u), html));
        cola.push(...enlacesInternos(html, u).filter(vale));
      }),
    );
    if (tanda.length) decir(`${salida.size} páginas de ${inicio.host}`);
  }
  return [...salida.values()];
}

/** Si la web vieja ya no está, sus páginas según el archivo de internet (archive.org), que es público. */
export async function recorrerArchivo(direccion: string, decir: (t: string) => void = () => {}, pedir: Pedir = pedirWeb): Promise<PaginaWeb[]> {
  const host = new URL(direccion).hostname.replace(/^www\./, "");
  const r = await pedir(`https://web.archive.org/cdx/search/cdx?url=${encodeURIComponent(host)}&matchType=domain&output=json&fl=original,timestamp&filter=statuscode:200&filter=mimetype:text/html&collapse=urlkey&limit=600`);
  if (!r?.ok) throw new Error("El archivo de internet (archive.org) no contesta. Prueba dentro de un rato.");
  const filas = ((await r.json()) as string[][]).slice(1);
  const unicas = new Map<string, [string, string]>();
  for (const [original, cuando] of filas) {
    const u = new URL(original);
    if (!u.search && !NO_ES_PAGINA.test(u.pathname) && !unicas.has(u.pathname)) unicas.set(u.pathname, [original, cuando]);
  }
  const salida: PaginaWeb[] = [];
  for (const [ruta, [original, cuando]] of [...unicas].slice(0, MAXIMO)) {
    const c = await pedir(`https://web.archive.org/web/${cuando}id_/${original}`);
    if (c?.ok) salida.push(leerPagina(ruta, await c.text()));
    decir(`${salida.length} de ${Math.min(unicas.size, MAXIMO)} páginas en el archivo de internet`);
  }
  return salida;
}

const plano = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const palabras = (t: string) => new Set(plano(t).split(/[^a-z0-9ñ]+/).filter((p) => p.length > 2));
const parecido = (a: Set<string>, b: Set<string>) => {
  let comunes = 0;
  for (const p of a) if (b.has(p)) comunes++;
  return comunes / (a.size + b.size - comunes || 1);
};
const conTildes = (ruta: string) => {
  try {
    return decodeURIComponent(ruta);
  } catch {
    return ruta; // un «%» suelto en la dirección
  }
};
const normal = (ruta: string) => plano(conTildes(ruta)).replace(/(index)?\.(html?|php)$/, "").replace(/\/+$/, "") || "/";

// Páginas que tienen casi todas las webs, con los nombres que se les suelen dar
const TIPICAS = [/contact|donde.?estamos|ubicacion|localizacion/, /nosotros|quien(es)?.?somos|about|sobre.?m|empresa|historia$/, /servicio|service/, /blog|noticia|news|actualidad|novedades/, /galeria|gallery|portfolio|portafolio|trabajos|proyecto|obras/, /precio|tarifa|price/, /carta|menu$/, /tienda|shop|producto|catalogo/, /privacidad|privacy/, /cookie/, /aviso.?legal|legal/, /reserva|booking|cita/];
const tipica = (p: PaginaWeb) => TIPICAS.findIndex((t) => t.test(normal(p.ruta).split("/").pop()!));

/** Para cada página vieja, la nueva que le corresponde. */
export function casar(vieja: PaginaWeb[], nueva: PaginaWeb[]): Casada[] {
  const porRuta = new Map(nueva.map((n) => [normal(n.ruta), n]));
  const preparar = (web: PaginaWeb[]) => {
    const p = web.map((x) => ({ x, texto: palabras(x.texto), titulo: palabras(x.titulo), nombre: palabras(normal(x.ruta)) }));
    // lo que sale en casi todas (menú, pie, nombre del negocio) no dice de qué va cada una
    const veces = new Map<string, number>();
    for (const y of p) for (const w of new Set([...y.texto, ...y.titulo])) veces.set(w, (veces.get(w) ?? 0) + 1);
    if (p.length >= 3) for (const y of p) for (const w of [...y.texto, ...y.titulo]) if (veces.get(w)! >= p.length * 0.8) y.texto.delete(w), y.titulo.delete(w);
    return p;
  };
  const [viejas, nuevas] = [preparar(vieja), preparar(nueva)];
  return viejas.map((v) => {
    const base = { de: v.x.ruta, titulo: v.x.titulo };
    const misma = porRuta.get(normal(v.x.ruta));
    if (misma) return { ...base, a: misma.ruta, seguridad: "igual" };
    let mejor: { a: string; nota: number } | undefined;
    for (const n of nuevas) {
      if (normal(n.x.ruta) === "/") continue; // mandar todo a la portada no sirve: Google lo toma como un error
      const t = tipica(v.x);
      const nota = Math.max(parecido(v.texto, n.texto), parecido(v.titulo, n.titulo) * 0.7, parecido(v.nombre, n.nombre) * 0.8, t >= 0 && t === tipica(n.x) ? 0.6 : 0);
      if (!mejor || nota > mejor.nota) mejor = { a: n.x.ruta, nota };
    }
    if (!mejor || mejor.nota < 0.2) return { ...base, seguridad: "ninguna" };
    return { ...base, a: mejor.a, seguridad: mejor.nota >= 0.45 ? "seguro" : "dudoso" };
  });
}

/** El archivo «_redirects» (Cloudflare y Netlify): cada dirección vieja, con y sin barra al final. */
export function lineasDeRedireccion(pares: { de: string; a: string }[]): string {
  const lineas = new Map<string, string>();
  for (const { de, a } of pares) {
    const sin = encodeURI(conTildes(de)).replace(/\/+$/, "");
    if (!sin || !a || normal(de) === normal(a)) continue;
    for (const d of /\.\w+$/.test(sin) ? [sin] : [sin, `${sin}/`]) lineas.set(d, `${d} ${encodeURI(conTildes(a))} 301`);
  }
  return [...lineas.values()].map((l) => `${l}\n`).join("");
}

export interface Mudanza {
  vieja: string;
  nueva: string;
  fecha: string;
  delArchivo: boolean;
  casadas: Casada[];
  paginasNuevas: string[];
}

async function main() {
  const arg = (n: string) => (process.argv.includes(`--${n}`) ? process.argv[process.argv.indexOf(`--${n}`) + 1] : undefined);
  const con = (u: string) => (/^https?:/i.test(u) ? u : `https://${u}`);
  const [vieja, nueva, salida] = [con(arg("vieja")!), con(arg("nueva")!), arg("salida")!];
  const delArchivo = process.argv.includes("--archivo");
  console.log("Recorriendo la web vieja");
  const antes = await (delArchivo ? recorrerArchivo : recorrer)(vieja, console.log);
  if (!antes.length) throw new Error(delArchivo ? "El archivo de internet no tiene copias de esa web." : "No se ha podido abrir la web vieja. Si ya no está publicada, marca «Ya no está publicada».");
  console.log("Recorriendo la web nueva");
  const despues = await recorrer(nueva, console.log);
  if (!despues.length) throw new Error("No se ha podido abrir la web nueva.");
  const casadas = casar(antes, despues);
  writeFileSync(salida, JSON.stringify({ vieja, nueva, fecha: new Date().toISOString(), delArchivo, casadas, paginasNuevas: despues.map((p) => p.ruta).sort() } satisfies Mudanza, null, 2));
  const n = (s: Casada["seguridad"]) => casadas.filter((c) => c.seguridad === s).length;
  console.log(`${antes.length} páginas viejas: ${n("igual")} siguen igual, ${n("seguro")} con su nueva, ${n("dudoso")} por mirar y ${n("ninguna")} sin pareja`);
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("mudanza/mudanza.ts")) main().catch((e) => { console.error((e as Error).message); process.exit(1); });
