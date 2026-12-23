// Lo que mira la revisión semanal (ronda 13). Solo para webs propias o de un cliente: prueba rutas privadas y
// versiones viejas del cifrado, y eso no se hace en webs de otros. Solo lee: ni envía formularios ni cambia nada.
import { promises as dns } from "node:dns";
import { connect } from "node:tls";
import { chromium, type Browser } from "playwright";
import { AXE, AXE_CORRER } from "../examen/visitar.js";
import { dominioDe } from "../app/salud.js";
import { conTildes } from "../mudanza/mudanza.js";
import { enlacesInternos, paginasDelSitemap, vigilarWeb } from "../vigilar/vigilar.js";
import type { Mirado, PaginaMirada } from "./evaluar.js";

const MAX_PAGINAS = 12;
/** Lo que a veces se publica sin querer junto con la web. */
const PRIVADAS = ["/.git/config", "/.git/HEAD", "/.env", "/.gitignore", "/.assetsignore", "/.pages.yml", "/.claude/launch.json", "/README.md", "/package.json", "/package-lock.json", "/wrangler.jsonc"];
/** DNI o NIE de una persona. El de una empresa es público y no se avisa. */
const NIF = /(?<![\w-])(?:\d{8}|[XYZ]-?\d{7})-?[A-Z](?![\w-])/;

const pedir = (url: string, redirect: RequestRedirect = "follow") => fetch(url, { redirect, signal: AbortSignal.timeout(15_000), headers: { "User-Agent": "Mozilla/5.0 (revision de mi web)" } }).catch(() => undefined);

/** ¿Deja entrar con TLS 1.0 o 1.1? undefined si no contesta o si este ordenador no sabe hablarlo. */
export function aceptaTlsViejo(host: string, port = 443): Promise<boolean | undefined> {
  return new Promise((ok) => {
    let contesta = false;
    // «SECLEVEL=0»: sin eso, el propio Node se niega a ofrecer versiones tan viejas. No se mira el certificado:
    // aquí solo importa si acepta la conexión, y no se manda nada por ella
    const s = connect({ host, port, servername: /[a-z]/i.test(host) ? host : undefined, minVersion: "TLSv1", maxVersion: "TLSv1.1", ciphers: "ALL:@SECLEVEL=0", rejectUnauthorized: false, timeout: 10_000 });
    s.on("connect", () => (contesta = true));
    s.on("secureConnect", () => (s.destroy(), ok(true)));
    s.on("timeout", () => (s.destroy(), ok(undefined)));
    s.on("error", (e: NodeJS.ErrnoException) => ok(contesta && e.code !== "ERR_SSL_NO_PROTOCOLS_AVAILABLE" ? false : undefined));
  });
}

/** Lo que dice el dominio de sus correos. undefined en lo que no se ha podido preguntar. */
async function mirarCorreo(dominio: string): Promise<Mirado["correo"]> {
  // «no hay ninguno» es una respuesta; quedarse sin red, no
  const txt = (nombre: string) => dns.resolveTxt(nombre).then((r) => r.map((x) => x.join("")), (e) => (/ENODATA|ENOTFOUND/.test(e.code) ? [] : undefined));
  const [suyos, dmarc, mx, ds] = await Promise.all([
    txt(dominio),
    txt(`_dmarc.${dominio}`),
    dns.resolveMx(dominio).then((r) => r.length > 0, () => false),
    // Node no sabe preguntar por la firma del dominio (DS): se pregunta al servicio público de Google
    pedir(`https://dns.google/resolve?name=${dominio}&type=DS`).then((r) => (r?.ok ? r.json() : undefined)).catch(() => undefined) as Promise<{ Status?: number; Answer?: { type: number }[] } | undefined>,
  ]);
  return {
    mx,
    spf: suyos && suyos.some((t) => /^v=spf1/i.test(t)),
    dmarc: dmarc && (dmarc.find((t) => /^v=dmarc1/i.test(t))?.match(/\bp=(\w+)/i)?.[1].toLowerCase() ?? "no"),
    dnssec: ds?.Status === 0 ? !!ds.Answer?.some((a) => a.type === 43) : undefined,
  };
}

// Va como texto porque se ejecuta dentro de la página (ver rendimiento.ts)
const LEER = `(() => {
  const meta = (s) => (document.querySelector(s)?.getAttribute("content") ?? "").trim();
  // un renglón por caja (título, párrafo, botón…): así se sabe qué palabra empieza frase y cuál es un nombre propio
  const caja = (e) => { while (e.parentElement && getComputedStyle(e).display.startsWith("inline")) e = e.parentElement; return e; };
  const nodos = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let texto = "", ultima;
  while (nodos.nextNode()) {
    if (nodos.currentNode.nodeType === 1) { if (nodos.currentNode.tagName === "BR") ultima = undefined; continue; }
    const e = nodos.currentNode.parentElement, t = nodos.currentNode.data.replace(/\\s+/g, " ");
    if (!t.trim() || e.closest("script, style, noscript, template")) continue;
    const suya = caja(e);
    texto += (suya === ultima ? "" : "\\n") + t;
    ultima = suya;
  }
  return {
    texto,
    titulo: document.title.trim(),
    descripcion: meta('meta[name="description"]'),
    canonica: !!document.querySelector('link[rel="canonical"][href]'),
    noindex: /noindex/i.test(meta('meta[name="robots"]')),
    animaciones: document.getAnimations().filter((a) => a.playState === "running" && a.effect?.getComputedTiming().iterations === Infinity && a.effect.target?.getClientRects().length).length,
  };
})()`;
const SE_SALE = `document.documentElement.scrollWidth - document.documentElement.clientWidth > 1`;

/** El error, igual una semana que otra (los códigos cambian en cada visita) y diciendo de quién es si es de Cloudflare. */
export function limpiarError(texto: string, html: string): string {
  if (/inline script|script-src/i.test(texto) && /cdn-cgi\/challenge-platform/.test(html)) return "la web bloquea un programa que Cloudflare mete en la página (cdn-cgi/challenge-platform)";
  return texto.split("\n")[0].replace(/'?(sha\d+|nonce)-[\w+/=]+'?/g, "$1").replace(/\?[\w=&%.-]+/g, "").slice(0, 200);
}

async function mirarPagina(navegador: Browser, url: string): Promise<PaginaMirada> {
  // «reducedMotion»: como alguien que ha pedido en su aparato que no haya animaciones
  const contexto = await navegador.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce", locale: "es-ES" });
  const page = await contexto.newPage();
  const consola = new Set<string>(), rotos = new Set<string>(), desborda: string[] = [];
  const { hostname, pathname } = new URL(url);
  page.on("pageerror", (e) => consola.add(e.message));
  page.on("console", (m) => {
    // «Failed to load resource» ya sale, mejor explicado, en lo que no carga
    if (m.type() === "error" && !/Failed to load resource/.test(m.text())) consola.add(m.text());
  });
  page.on("response", (r) => {
    const u = new URL(r.url());
    if (r.status() >= 400 && u.hostname === hostname && r.request().resourceType() !== "document") rotos.add(u.pathname);
  });
  try {
    const respuesta = await page.goto(url, { waitUntil: "load", timeout: 30_000 });
    // de pantalla en pantalla, para que cargue lo que solo carga al bajar
    await page.evaluate(`(async () => { for (let y = 0; y < Math.min(document.body.scrollHeight, 12000); y += 700) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } scrollTo(0, 0); })()`);
    await page.waitForTimeout(400);
    const datos = (await page.evaluate(LEER)) as Pick<PaginaMirada, "titulo" | "descripcion" | "canonica" | "noindex" | "animaciones" | "texto">;
    await page.evaluate(AXE);
    const accesibilidad = (await page.evaluate(AXE_CORRER).catch(() => ({}))) as Record<string, number>;
    const html = await page.content();
    if (/noindex/i.test(respuesta?.headers()["x-robots-tag"] ?? "")) datos.noindex = true;
    if (await page.evaluate(SE_SALE)) desborda.push("ordenador");
    await page.setViewportSize({ width: 375, height: 800 });
    await page.waitForTimeout(200);
    if (await page.evaluate(SE_SALE)) desborda.push("móvil");
    // sin números: para las faltas no hacen falta y así no se guardan teléfonos ni NIF
    return { ...datos, accesibilidad, ruta: conTildes(pathname), conNif: NIF.test(datos.texto), desborda, rotos: [...rotos], consola: [...new Set([...consola].map((e) => limpiarError(e, html)))], texto: datos.texto.replace(/\S*\d\S*/g, " ").trim() };
  } finally {
    await contexto.close();
  }
}

export async function mirar(w: { nombre: string; url: string; frases?: string[] }, decir: (t: string) => void = () => {}): Promise<Mirado> {
  const { protocol, hostname, host, origin } = new URL(w.url);
  const conCandado = protocol === "https:";
  decir("Páginas, enlaces, formularios y candado");
  const { paginas: cuantas, avisos, mirado } = await vigilarWeb(w, { sinCertificado: !conCandado });
  const m: Mirado = { url: w.url, fecha: new Date().toISOString(), vigilancia: { paginas: cuantas, avisos, mirado }, cabeceras: {}, publicadas: [], privadasMiradas: PRIVADAS.length, sitemap: false, robotsCierra: false, paginas: [] };
  const portada = await pedir(w.url);
  if (!cuantas || !portada?.ok) return m;
  m.cabeceras = Object.fromEntries(portada.headers);

  decir("Archivos privados y seguridad");
  await Promise.all(
    PRIVADAS.map(async (ruta) => {
      const r = await pedir(origin + ruta, "manual");
      // hay servidores que contestan con la portada a todo lo que no existe: eso no es un archivo publicado
      if (r?.status === 200 && !/^\s*</.test(await r.text())) m.publicadas.push(ruta);
    }),
  );
  m.publicadas.sort();
  const [robots, sitemap, security] = await Promise.all([pedir(`${origin}/robots.txt`), pedir(`${origin}/sitemap.xml`), pedir(`${origin}/.well-known/security.txt`)]);
  // la regla para todos («User-agent: *») que cierra la web entera
  m.robotsCierra = robots?.ok ? /user-agent:\s*\*\s*\n(?:(?!user-agent:)[^\n]*\n)*?disallow:\s*\/\s*(?:\n|$)/i.test((await robots.text()).replace(/\r/g, "")) : false;
  const mapa = sitemap?.ok ? await sitemap.text() : "";
  m.sitemap = /<loc>/i.test(mapa);
  const caduca = security?.ok ? (await security.text()).match(/^expires:\s*(\S+)/im)?.[1] : undefined;
  if (caduca && !Number.isNaN(Date.parse(caduca))) m.securityCaduca = new Date(caduca).toISOString();
  if (conCandado) {
    const esElDominio = hostname === dominioDe(hostname);
    m.tlsViejo = await aceptaTlsViejo(hostname);
    const [sinCandado, conWww] = await Promise.all([pedir(`http://${host}/`), esElDominio ? pedir(`https://www.${host}/`) : undefined]);
    // el correo cuelga del dominio, no de un subdominio
    if (hostname.replace(/^www\./, "") === dominioDe(hostname)) m.correo = await mirarCorreo(dominioDe(hostname));
    if (sinCandado) m.aHttps = sinCandado.url.startsWith("https:");
    // un subdominio («tienda.bar.es») no tiene por qué tener su «www»
    if (esElDominio) m.www = !!conWww?.ok;
  }

  const navegador = await chromium.launch();
  try {
    const urls = [...new Set([new URL(w.url).href, ...(m.sitemap ? paginasDelSitemap(mapa, w.url) : enlacesInternos(await portada.text(), w.url))])].slice(0, MAX_PAGINAS);
    for (const url of urls) {
      decir(`Mirando ${new URL(url).pathname}`);
      // la que no se abre ya la ha apuntado vigilarWeb
      await mirarPagina(navegador, url).then((p) => m.paginas.push(p), () => {});
    }
  } finally {
    await navegador.close();
  }
  return m;
}
