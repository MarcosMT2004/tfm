// Mejora 3 de la segunda tanda (2026-12-16): vigilar las webs publicadas, una vez al día.
//
// Una web se puede romper sin que nadie la toque: el alojamiento se cae, una página desaparece, caduca el
// candado o el dominio, o el formulario de contacto deja de tener a dónde enviar. Esto lo mira como un
// visitante (solo pide páginas; no envía el formulario, que le llegaría al cliente de verdad) y deja un
// informe. Lo lanza cada mañana el flujo «Vigilar» del repositorio tfm, que es público: no gasta minutos.
// Si algo grave falla, la ejecución sale en rojo y GitHub le manda un correo a Marcos.
//
//   npx tsx src/vigilar/vigilar.ts --webs vigilar.json [--informe informe.md] [--json vigilancia.json]
import { readFileSync, writeFileSync } from "node:fs";
import { caducidadCertificado, caducidadDominio, comprobarEnlaces, cuandoCaduca, enlacesDeFuera, mismoSitio } from "../app/salud.js";
import { contenidoCaducado, textoVisible } from "./caducado.js";
import { frasesQueFaltan, paginaDelAlojamiento } from "./frases.js";

export interface WebVigilada {
  nombre: string;
  url: string;
  /** Ronda 6, mejora 7: frases (o enlaces «tel:», «mailto:») que tienen que estar siempre en alguna página. */
  frases?: string[];
  /** Ronda 6, mejora 9: el repositorio de la web («dueño/nombre»), para el semáforo del móvil. */
  repo?: string;
}
export interface AvisoVigilancia {
  grave: boolean;
  que: string;
}
export interface Vigilancia extends WebVigilada {
  paginas: number;
  /** Lo que se ha mirado, para que «todo bien» diga algo: enlaces, formularios y días que les quedan al candado y al dominio. */
  mirado?: { enlaces: number; formularios: number; candado?: number; dominio?: number };
  avisos: AvisoVigilancia[];
  segundos: number;
}

const DIA = 86_400_000;
const MAX_PAGINAS = 20; // las del sitemap (o las enlazadas desde la portada), para no tardar
const SEGUNDOS = 15;
// códigos con los que las redes sociales contestan a un programa aunque el enlace esté bien
const NO_CUENTAN = /da error (401|403|429|999)\b/;

const mismaWeb = (u: URL, base: string) => mismoSitio(u.hostname, new URL(base).hostname);
/** Una dirección de la propia web, escrita siempre igual («www» o no, como en `base`): así no se mira dos veces. */
function deLaWeb(direccion: string, base: string): URL | undefined {
  try {
    const u = new URL(direccion, base);
    if (!/^https?:$/.test(u.protocol) || !mismaWeb(u, base)) return undefined;
    u.hostname = new URL(base).hostname;
    return u;
  } catch {
    return undefined; // dirección mal escrita: se salta
  }
}

/** Las páginas que dice el sitemap.xml, solo de la propia web, sin repetir. */
export function paginasDelSitemap(xml: string, base: string, max = MAX_PAGINAS): string[] {
  const salida = new Set<string>();
  for (const m of xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)) {
    const u = deLaWeb(m[1], base);
    if (u) salida.add(u.href);
  }
  return [...salida].slice(0, max);
}

/** Los enlaces de una página a otras páginas de la misma web (sin anclas, correos, hojas de estilo…). */
export function enlacesInternos(html: string, base: string): string[] {
  const salida = new Set<string>();
  for (const m of html.matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"']+)["']/gi)) {
    const u = deLaWeb(m[1].replace(/&amp;/g, "&"), base);
    if (!u) continue;
    u.hash = "";
    salida.add(u.href);
  }
  return [...salida].filter((u) => u !== new URL(base).href);
}

/** Los formularios de una página: a dónde envían (undefined = lo hace la propia página con JavaScript). */
export function formularios(html: string, base: string): { accion?: string; metodo: string }[] {
  return [...html.matchAll(/<form\b([^>]*)>/gi)].map((m) => {
    const accion = m[1].match(/\baction\s*=\s*["']([^"']*)["']/i)?.[1];
    const metodo = (m[1].match(/\bmethod\s*=\s*["']?(\w+)/i)?.[1] ?? "get").toLowerCase();
    return { accion: accion && URL.canParse(accion, base) ? new URL(accion, base).href : accion || undefined, metodo };
  });
}

async function pedirPagina(url: string): Promise<{ estado: number; html: string } | undefined> {
  try {
    const r = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(SEGUNDOS * 1000), headers: { "User-Agent": "Vigilar (TFM Guardián)" } });
    return { estado: r.status, html: r.ok ? await r.text() : "" };
  } catch {
    return undefined;
  }
}

const corta = (url: string, base: string) => (URL.canParse(url) && mismaWeb(new URL(url), base) ? new URL(url).pathname : url);

/** Vigila una web publicada. Solo lee (como un visitante). */
export async function vigilarWeb(w: WebVigilada, o: { sinCertificado?: boolean; hoy?: Date } = {}): Promise<Vigilancia> {
  const inicio = Date.now();
  const hoy = o.hoy ?? new Date();
  const avisos: AvisoVigilancia[] = [];
  const mirado: NonNullable<Vigilancia["mirado"]> = { enlaces: 0, formularios: 0 };
  const fin = (paginas: number): Vigilancia => ({ ...w, paginas, mirado, avisos, segundos: Math.round((Date.now() - inicio) / 1000) });

  // 1. La portada
  const portada = await pedirPagina(w.url);
  if (!portada || portada.estado >= 400) {
    avisos.push({ grave: true, que: `la portada no responde${portada ? ` (error ${portada.estado})` : ""}: nadie puede ver la web` });
    return fin(0);
  }
  // ronda 6, mejora 7: una página de «cuenta suspendida» o «dominio a la venta» también responde bien
  const delAlojamiento = paginaDelAlojamiento(portada.html);
  if (delAlojamiento) {
    avisos.push({ grave: true, que: `la portada es una página del alojamiento («${delAlojamiento}»), no tu web: nadie la ve` });
    return fin(1);
  }

  // 2. Las páginas: las del sitemap.xml o, si no tiene, las enlazadas desde la portada
  const sitemap = await pedirPagina(new URL("/sitemap.xml", w.url).href);
  const lista = sitemap?.estado === 200 && /<loc>/i.test(sitemap.html) ? paginasDelSitemap(sitemap.html, w.url) : enlacesInternos(portada.html, w.url).slice(0, MAX_PAGINAS);
  const paginas = new Map<string, string>([[new URL(w.url).href, portada.html]]);
  for (const url of lista.filter((u) => !paginas.has(u))) {
    const p = await pedirPagina(url);
    if (!p || p.estado >= 400) avisos.push({ grave: true, que: `la página ${corta(url, w.url)} ${p ? `da error ${p.estado}` : "no responde"}` });
    else paginas.set(url, p.html);
  }

  // ronda 6, mejora 7: las frases que no pueden faltar (el nombre, el teléfono, «Reservar»…)
  for (const f of frasesQueFaltan([...paginas.values()], w.frases ?? [])) avisos.push({ grave: true, que: `ya no sale «${f}» en ninguna página de la web` });
  // ronda 6, mejora 2: anuncios con fechas que ya pasaron, y la Navidad en febrero
  const caducados = new Set<string>();
  for (const [url, h] of paginas)
    for (const c of contenidoCaducado(textoVisible(h), hoy))
      if (!caducados.has(c.que)) {
        caducados.add(c.que);
        avisos.push({ grave: false, que: `en ${corta(url, w.url)}, ${c.que}` });
      }

  // 3. Enlaces entre páginas (que no se hayan mirado ya) y a otras webs
  const internos = [...new Set([...paginas.values()].flatMap((h) => enlacesInternos(h, w.url)))].filter((u) => !paginas.has(u) && !lista.includes(u)).slice(0, 30);
  for (const r of await comprobarEnlaces(internos, SEGUNDOS)) avisos.push({ grave: true, que: `un enlace de la web lleva a ${corta(r.url, w.url)}, que ${r.porque}` });
  const fuera = [...new Set([...paginas.values()].flatMap((h) => enlacesDeFuera(h, w.url)))].slice(0, 40);
  mirado.enlaces = internos.length + fuera.length;
  for (const r of (await comprobarEnlaces(fuera, SEGUNDOS)).filter((x) => !NO_CUENTAN.test(x.porque))) avisos.push({ grave: false, que: `un enlace a otra web ya no funciona: ${r.url} (${r.porque})` });

  // 4. Formularios: que tengan a dónde enviar. NO se envían (le llegaría al cliente un mensaje de verdad).
  const forms = [...paginas.values()].flatMap((h) => formularios(h, w.url));
  mirado.formularios = new Set(forms.map((f) => f.accion ?? "(la propia página)")).size;
  const acciones = new Set(forms.map((f) => f.accion).filter((a): a is string => !!a && /^https?:/.test(a)));
  for (const r of await comprobarEnlaces([...acciones], SEGUNDOS))
    if (/da error (404|410)\b|no responde/.test(r.porque)) avisos.push({ grave: true, que: `el formulario envía a ${corta(r.url, w.url)}, que ${r.porque}: los mensajes no llegarían` });

  // 5. Candado y dominio
  if (!o.sinCertificado) {
    const host = new URL(w.url).hostname;
    const [cert, dominio] = await Promise.all([caducidadCertificado(host), caducidadDominio(host)]);
    const dias = (d: Date) => Math.round((d.getTime() - hoy.getTime()) / DIA);
    if (cert) mirado.candado = dias(cert);
    if (dominio) mirado.dominio = dias(dominio);
    if (cert && dias(cert) < 14) avisos.push({ grave: true, que: `el candado (certificado de seguridad) ${cuandoCaduca(dias(cert))}` });
    if (dominio && dias(dominio) < 30) avisos.push({ grave: dias(dominio) < 7, que: `el dominio ${cuandoCaduca(dias(dominio))}: hay que renovarlo` });
  }
  return fin(paginas.size);
}

const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** El informe de una vuelta de vigilancia, con lo que falla primero. */
export function informeVigilancia(resultados: Vigilancia[], hoy: Date): string {
  const mal = resultados.filter((r) => r.avisos.some((a) => a.grave));
  const l = [mal.length ? `# ⛔ ${mal.length} de ${resultados.length} webs tienen algo mal` : `# ✅ Las ${resultados.length} webs funcionan`, "", `Vigilancia del ${hoy.toISOString().slice(0, 10)}. Solo se miran las webs como un visitante: no se envía ningún formulario.`, ""];
  const orden = [...resultados].sort((a, b) => Number(b.avisos.some((x) => x.grave)) - Number(a.avisos.some((x) => x.grave)) || b.avisos.length - a.avisos.length);
  for (const r of orden) {
    if (!r.avisos.length) {
      const m = r.mirado;
      const detalles = [`${r.paginas} páginas`, ...(m ? [`${m.enlaces} enlaces`, `${m.formularios} ${m.formularios === 1 ? "formulario" : "formularios"}`] : []), ...(m?.candado !== undefined ? [`candado para ${m.candado} días`] : []), ...(m?.dominio !== undefined ? [`dominio para ${m.dominio} días`] : [])];
      l.push(`✅ ${r.nombre}: todo bien (${detalles.join(", ")}).`, "");
      continue;
    }
    l.push(`## ${r.avisos.some((a) => a.grave) ? "⛔" : "⚠️"} ${r.nombre}`, "", r.url, "");
    for (const a of [...r.avisos].sort((x, y) => Number(y.grave) - Number(x.grave))) l.push(`- ${a.grave ? "⛔" : "⚠️"} ${mayuscula(a.que)}.`);
    l.push("");
  }
  return l.join("\n");
}

async function main() {
  const arg = (n: string) => (process.argv.includes(`--${n}`) ? process.argv[process.argv.indexOf(`--${n}`) + 1] : undefined);
  const webs = JSON.parse(readFileSync(arg("webs") ?? "vigilar.json", "utf-8")).webs as WebVigilada[];
  const hoy = new Date();
  const resultados: Vigilancia[] = [];
  for (const w of webs) resultados.push(await vigilarWeb(w, { hoy }));
  const md = informeVigilancia(resultados, hoy);
  if (arg("informe")) writeFileSync(arg("informe")!, md);
  if (arg("json")) writeFileSync(arg("json")!, JSON.stringify({ version: 1, fecha: hoy.toISOString(), webs: resultados }, null, 2));
  console.log(md);
  process.exitCode = resultados.some((r) => r.avisos.some((a) => a.grave)) ? 1 : 0;
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("vigilar/vigilar.ts")) main().catch((e) => { console.error(e); process.exit(2); });
