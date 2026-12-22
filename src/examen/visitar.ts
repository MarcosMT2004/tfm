// Ronda 8, función 6: visita una web como lo haría una persona con un móvil y apunta lo que ve. Solo lee: no
// escribe en ella, no envía formularios y abre como mucho ocho páginas, de una en una.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { chromium, type Browser, type Page } from "playwright";
import { caducidadCertificado, caducidadDominio, comprobarEnlaces, enlacesDeFuera } from "../app/salud.js";
import { sitiosDeFuera } from "../guardian/terceros.js";
import { enlacesInternos, paginasDelSitemap } from "../vigilar/vigilar.js";
import type { PaginaVisitada, Visita } from "./puntuar.js";

const MAX_PAGINAS = 8;
const DIA = 86_400_000;
export const AXE = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf-8");
// códigos con los que las redes sociales contestan a un programa aunque el enlace esté bien (como en vigilar.ts)
const NO_CUENTAN = /da error (401|403|429|999)\b/;

// Va como texto porque se ejecuta dentro de la página (ver rendimiento.ts).
const LEER = `(() => {
  const meta = (s) => (document.querySelector(s)?.getAttribute("content") ?? "").trim();
  const fotos = [...document.images].filter((i) => i.naturalWidth > 1 && i.getBoundingClientRect().width > 1);
  const texto = document.body?.innerText ?? "";
  const negocio = [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => s.textContent).join(" ");
  const anios = [...texto.matchAll(/(?:©|copyright)[^\\n]{0,40}?((?:19|20)\\d\\d)(?:\\s*[-–]\\s*((?:19|20)\\d\\d))?/gi)].map((m) => Number(m[2] ?? m[1]));
  return {
    titulo: document.title.trim(),
    descripcion: meta('meta[name="description"]'),
    h1: document.querySelectorAll("h1").length,
    idioma: document.documentElement.lang ?? "",
    viewport: /width/.test(meta('meta[name="viewport"]')),
    noindex: /noindex/i.test(meta('meta[name="robots"]')),
    compartir: !!meta('meta[property="og:image"]'),
    fotos: fotos.length,
    fotosSinAlt: [...document.images].filter((i) => !i.hasAttribute("alt")).length,
    fotosGrandes: fotos.filter((i) => i.naturalWidth > 1000 && i.naturalWidth > i.getBoundingClientRect().width * devicePixelRatio * 2).length,
    desborda: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
    formularios: [...document.forms].filter((f) => f.querySelector('input[type="email"], textarea, input[type="tel"]')).length,
    telefonos: (texto.match(/(?<!\\d)[6789]\\d{2}[ .]?\\d{3}[ .]?\\d{3}(?!\\d)|(?<!\\d)[6789]\\d{2}(?:[ .]\\d{2}){3}(?!\\d)/g) ?? []).length,
    enlacesTel: document.querySelectorAll('a[href^="tel:"], a[href*="wa.me/"]').length,
    enlaces: [...document.links].map((a) => a.textContent.trim().slice(0, 60) + " " + a.getAttribute("href")).slice(0, 300),
    negocio: /"@type"\\s*:\\s*\\[?\\s*"[^"]*(Business|Organization|Store|Restaurant|Bakery|Hotel|Person|Dentist|Physician|Gallery)/i.test(negocio),
    anio: anios.length ? Math.max(...anios) : undefined,
    hechaCon: meta('meta[name="generator"]'),
  };
})()`;

export const AXE_CORRER = `axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] }, resultTypes: ["violations"] }).then((r) => Object.fromEntries(r.violations.map((v) => [v.id, v.nodes.length])))`;

async function visitarPagina(navegador: Browser, url: string, fotos?: { movil: string }): Promise<{ pagina: PaginaVisitada; html: string; hechaCon?: string }> {
  const host = new URL(url).hostname.replace(/^www\./, "");
  const esPropia = (h: string) => h === host || h.endsWith(`.${host}`);
  // una visita nueva para cada página: así las cookies que aparecen son las que pone ella
  const contexto = await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: "es-ES" });
  const page: Page = await contexto.newPage();
  const ruta = new URL(url).pathname;
  let bytes = 0;
  let erroresJs = 0;
  const rotos = new Set<string>();
  const pesos: Promise<void>[] = [];
  page.on("pageerror", () => erroresJs++);
  page.on("requestfinished", (r) => void pesos.push(r.sizes().then((s) => void (bytes += s.responseBodySize), () => {})));
  page.on("response", (r) => {
    const u = new URL(r.url());
    if (r.status() >= 400 && esPropia(u.hostname.replace(/^www\./, "")) && ["image", "stylesheet", "script", "font"].includes(r.request().resourceType())) rotos.add(u.pathname);
  });
  try {
    const inicio = Date.now();
    const respuesta = await page.goto(url, { waitUntil: "load", timeout: 30_000 });
    const segundos = (Date.now() - inicio) / 1000;
    const html = await page.content();
    if (fotos) await page.waitForTimeout(1500); // que acaben las animaciones de entrada
    if (fotos) await page.screenshot({ path: fotos.movil, type: "jpeg", quality: 80 });
    // lo que se carga al bajar; de pantalla en pantalla, como quien lee
    await page.evaluate(`(async () => { for (let y = 0; y < Math.min(document.body.scrollHeight, 12000); y += 800) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } scrollTo(0, 0); })()`);
    await page.waitForTimeout(500);
    const { hechaCon, ...datos } = (await page.evaluate(LEER)) as Omit<PaginaVisitada, "ruta" | "estado"> & { hechaCon: string };
    await page.evaluate(AXE); // así y no como <script>: una web bien protegida lo bloquearía y se quedaría sin mirar
    const accesibilidad = (await page.evaluate(AXE_CORRER).catch(() => ({}))) as Record<string, number>;
    const cookies = (await contexto.cookies()).map((c) => c.domain.replace(/^\.?(www\.)?/, "")).filter((d) => !esPropia(d));
    await Promise.all(pesos);
    return { hechaCon, html, pagina: { ...datos, ruta, estado: respuesta?.status() ?? 200, bytes, segundos, erroresJs, rotos: [...rotos], accesibilidad, terceros: sitiosDeFuera(html).filter((h) => !esPropia(h)), cookiesDeFuera: [...new Set(cookies)] } };
  } finally {
    await contexto.close();
  }
}

const NO_SE_ABRE = (ruta: string, estado: number): PaginaVisitada => ({ ruta, estado, titulo: "", descripcion: "", h1: 0, idioma: "", viewport: false, noindex: false, compartir: false, fotos: 0, fotosSinAlt: 0, fotosGrandes: 0, bytes: 0, segundos: 0, desborda: 0, rotos: [], erroresJs: 0, accesibilidad: {}, terceros: [], cookiesDeFuera: [], formularios: 0, telefonos: 0, enlacesTel: 0, enlaces: [], negocio: false });

const pedir = (url: string) => fetch(url, { redirect: "follow", signal: AbortSignal.timeout(15_000), headers: { "User-Agent": "Mozilla/5.0 (examen de la web)" } }).catch(() => undefined);

/** Páginas distintas, no ocho noticias iguales: de cada carpeta se coge primero una. */
export function elegirPaginas(urls: string[], max: number): string[] {
  const grupos = new Map<string, string[]>();
  for (const u of new Set(urls)) {
    if (/\.(pdf|jpe?g|png|webp|zip|docx?|xml)$/i.test(new URL(u).pathname)) continue;
    const g = new URL(u).pathname.split("/").slice(0, -1).join("/") || "/";
    grupos.set(g, [...(grupos.get(g) ?? []), u]);
  }
  // las sueltas de la raíz son casi siempre las importantes (contacto, carta…): entran todas las que quepan
  const raiz = grupos.get("/") ?? [];
  grupos.delete("/");
  const otras = [...grupos.values()];
  const una = otras.map((g) => g[0]);
  return [...new Set([...raiz.slice(0, Math.max(3, max - una.length)), ...una, ...raiz, ...otras.flat()])].slice(0, max);
}

export async function visitar(direccion: string, o: { fotos?: { movil: string }; decir?: (t: string) => void; sinRed?: boolean } = {}): Promise<Visita> {
  const decir = o.decir ?? (() => {});
  const url = new URL(/^https?:/i.test(direccion) ? direccion : `https://${direccion}`).href;
  if (!/^https?:$/.test(new URL(url).protocol)) throw new Error("Pon una dirección que empiece por http:// o https://");
  const v: Visita = { url, fecha: new Date().toISOString(), https: url.startsWith("https:"), sitemap: false, paginas: [], enlacesRotos: [] };
  const navegador = await chromium.launch();
  try {
    decir("Abriendo la portada en un móvil");
    let htmls: string[] = [];
    try {
      const p = await visitarPagina(navegador, url, o.fotos);
      v.paginas.push(p.pagina);
      v.hechaCon = p.hechaCon || undefined;
      htmls = [p.html];
    } catch {
      v.paginas.push(NO_SE_ABRE(new URL(url).pathname, 599));
      return v;
    }
    if (v.paginas[0].estado >= 400) return v;
    const sm = await pedir(new URL("/sitemap.xml", url).href);
    const mapa = sm?.ok ? await sm.text() : "";
    v.sitemap = /<loc>/i.test(mapa);
    const otras = elegirPaginas([...enlacesInternos(htmls[0], url), ...paginasDelSitemap(mapa, url)].filter((u) => new URL(u).pathname !== new URL(url).pathname), MAX_PAGINAS - 1);
    for (const u of otras) {
      decir(`Mirando ${new URL(u).pathname}`);
      try {
        const p = await visitarPagina(navegador, u);
        v.paginas.push(p.pagina);
        htmls.push(p.html);
      } catch {
        v.paginas.push(NO_SE_ABRE(new URL(u).pathname, 599));
      }
    }
    decir("Probando los enlaces");
    const vistas = new Set([url, ...otras]);
    const enlaces = [...new Set(htmls.flatMap((h) => [...enlacesInternos(h, url), ...enlacesDeFuera(h, url)]))].filter((u) => !vistas.has(u)).slice(0, 50);
    const rotos = (await comprobarEnlaces(enlaces)).filter((r) => !NO_CUENTAN.test(r.porque));
    // si no responde ninguno, lo que falla es la conexión de este ordenador, no la web
    v.enlacesRotos = rotos.length > 3 && rotos.length === enlaces.length && rotos.every((r) => /no responde/.test(r.porque)) ? [] : rotos;
    if (v.https && !o.sinRed) {
      decir("Mirando el candado y el dominio");
      const host = new URL(url).hostname;
      const [cert, dominio, sinCandado] = await Promise.all([caducidadCertificado(host), caducidadDominio(host.replace(/^www\./, "")), pedir(`http://${host}/`)]);
      const dias = (d?: Date) => (d ? Math.round((d.getTime() - Date.now()) / DIA) : undefined);
      v.candadoDias = dias(cert);
      v.dominioDias = dias(dominio);
      if (sinCandado) v.redirigeAHttps = sinCandado.url.startsWith("https:");
    }
    return v;
  } finally {
    await navegador.close();
  }
}
