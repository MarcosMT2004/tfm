// El detector: genera la web y mira si está rota. Solo busca fallos que se pueden medir sin opinar
// sobre el diseño:
//   1. no-publica      → la orden que genera la web falla (la publicación se para entera).
//   2. despliegue      → un archivo publicado pasa del límite del alojamiento (Cloudflare: 25 MB).
//   3. recurso-roto    → una página apunta a una foto, CSS o JS que no existe.
//   4. se-sale         → algo se sale por el lateral de la pantalla (aparece barra horizontal).
//   5. texto-tecnico   → se ve «None», «undefined», «null», «NaN» o «[object Object]».
//   6. ejecuta-codigo  → un texto del panel ejecuta código en la página (salta un aviso del navegador).
//   7. error-js        → la página lanza un error de JavaScript.
//   (8. frenado        → la web comprueba sus datos al generarse y se niega a publicar: lo decide main.ts.)
import { conLimites } from "../limites.js";
import { exec } from "node:child_process";
import { createHash } from "node:crypto";
import { createServer, Server } from "node:http";
import { existsSync, readFileSync, readdirSync, statSync, createReadStream } from "node:fs";
import { extname, join, posix, relative } from "node:path";
import { Browser } from "playwright";
import { ConfigWeb } from "./config.js";
import { FotoMedida, fotosRecortadas } from "./recorte.js";
import { localizar } from "./localizar.js";

export interface Problema {
  tipo: string;
  firma: string; // lo que identifica el fallo: dos problemas con la misma firma son el mismo fallo
  detalle: string;
  /** Solo en «se-sale»: la regla del CSS que lo provoca y el arreglo de una línea (localizar.ts). Para Marcos. */
  arreglo?: string;
}

export const PANTALLAS = { movil: { width: 390, height: 844 }, ordenador: { width: 1366, height: 900 } };

/** Una dirección como se lee («mi%20foto.jpg» → «mi foto.jpg»). Con un «%» suelto (un texto pegado) no se puede: se deja tal cual. */
function legible(direccion: string): string {
  try {
    return decodeURIComponent(direccion);
  } catch {
    return direccion;
  }
}

// ---------- 1. Generar la web ----------
/** Genera la web. Si falla, lo intenta una segunda vez: hay webs que fallan solas de vez en cuando, y eso no es culpa del cambio. */
export async function construir(carpeta: string, orden: string): Promise<{ ok: boolean; salida: string; ms: number }> {
  // web de HTML ya hecho (lee lo del panel al abrirse): no hay nada que generar
  if (!orden.trim()) return { ok: true, salida: "", ms: 0 };
  const primera = await generar(carpeta, orden);
  if (primera.ok || primera.ms >= TOPE_MS) return primera; // si se ha pasado de tiempo, repetir solo haría esperar más
  return generar(carpeta, orden);
}

const TOPE_MS = 300_000;

function generar(carpeta: string, orden: string): Promise<{ ok: boolean; salida: string; ms: number }> {
  const t = Date.now();
  return new Promise((resolve) => {
    exec(conLimites(orden), { cwd: carpeta, timeout: TOPE_MS, maxBuffer: 50 * 1024 * 1024 }, (err, stdout, stderr) =>
      // sin los colores de la consola (\x1b[31m…): si no, ensucian el informe y los avisos
      resolve({ ok: !err, salida: (stdout + stderr).replace(/\x1b\[[0-9;]*m/g, ""), ms: Date.now() - t }),
    );
  });
}

/** Resume un error de Python en una firma: tipo de error y línea del código donde salta. */
export function firmaDeError(salida: string): string {
  const lineas = salida.trim().split("\n");
  const ultima = lineas[lineas.length - 1] ?? "";
  const tipo = (ultima.match(/^([\w.]+(Error|Exception|Warning)\w*)/) ?? [, ultima.replace(/«[^»]*»?/g, "«…»").slice(0, 80)])[1];
  const sitios = [...salida.matchAll(/File "([^"]+)", line (\d+)/g)].filter((m) => !m[1].includes("/lib/python"));
  // generadores en JavaScript (Astro, Eleventy): el error original y la plantilla donde salta
  if (!sitios.length) {
    const limpio = salida.replace(/\x1b\[[0-9;]*m/g, "");
    // Eleventy da el error original; Astro pone el mensaje justo antes de «Stack trace:»
    const original = limpio.match(/Original error stack trace: (.+)/)?.[1] ?? limpio.match(/\n\s*([^\n]+)\n\s*Stack trace:/)?.[1]?.trim();
    const linea = original ?? limpio.split("\n").map((l) => l.replace(/^\[11ty\]\s*/, "").trim()).find((l) => /\b\w*(Error|Exception)\b[:\]]|\[ERROR\]|is not defined|Cannot read/.test(l));
    const plantilla = limpio.match(/template \.\/([^\s]+)/)?.[1] ?? limpio.match(/\b(src\/(?:pages|layouts|components)\/[\w/.\[\]-]+\.(?:astro|njk|ts|js))/)?.[1];
    if (linea) {
      const normal = linea
        .replace(/→ [\w-]+/g, "→ …") // nombre de la entrada concreta
        .replace(/(?:[A-Za-z]:)?[\\/][^\s'"`]+/g, "…") // rutas de archivos
        .replace(/«[^»]*»|"[^"]*"|'[^']*'|`[^`]*`/g, "«…»")
        .replace(/\d+/g, "N")
        .slice(0, 110);
      return plantilla ? `${normal} (en ${plantilla})` : normal;
    }
  }
  const sitio = sitios.length ? `${sitios[sitios.length - 1][1].split("/").slice(-2).join("/")}:${sitios[sitios.length - 1][2]}` : "?";
  // los mensajes propios del generador llevan el valor entre «»: se quita para que el mismo fallo no salga repetido
  return sitio === "?" ? tipo : `${tipo} en ${sitio}`;
}

// ---------- 2. Archivos demasiado grandes para publicarse ----------
function patrones(carpeta: string, archivo?: string): RegExp[] {
  if (!archivo || !existsSync(join(carpeta, archivo))) return [];
  return readFileSync(join(carpeta, archivo), "utf-8")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"))
    .map((p) => {
      const re = p.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[^/]*");
      return p.includes("/") ? new RegExp(`^${re}(/|$)`) : new RegExp(`(^|/)${re}(/|$)`);
    });
}

export function archivosDemasiadoGrandes(carpeta: string, cfg: ConfigWeb): Problema[] {
  const ignorar = patrones(carpeta, cfg.noSePublica);
  const limite = cfg.limiteArchivoMB * 1024 * 1024;
  const problemas: Problema[] = [];
  const recorrer = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const ruta = join(dir, e.name);
      const rel = relative(join(carpeta, cfg.salida), ruta).split("\\").join("/");
      if (ignorar.some((re) => re.test(rel)) || e.name === ".git" || e.name === "node_modules") continue;
      if (e.isDirectory()) recorrer(ruta);
      else if (statSync(ruta).size > limite)
        problemas.push({ tipo: "despliegue", firma: `despliegue: archivo de más de ${cfg.limiteArchivoMB} MB`, detalle: `${rel} (${(statSync(ruta).size / 1048576).toFixed(1)} MB)` });
    }
  };
  recorrer(join(carpeta, cfg.salida));
  return problemas;
}

// ---------- 3. Enlaces a archivos que no existen (se mira el HTML generado) ----------
/**
 * La subcarpeta en la que vive la web («taller» en usuario.github.io/taller/), o "" si está en la raíz. Sus
 * páginas piden «/taller/estilos.css», pero al generarla el archivo queda en «estilos.css»: sin saberlo, se
 * miraría la web sin estilos y toda foto nueva parecería rota.
 */
export function subcarpetaDe(carpeta: string): string {
  if (!existsSync(join(carpeta, "index.html"))) return "";
  const html = readFileSync(join(carpeta, "index.html"), "utf-8");
  const pide = [...html.matchAll(/\s(?:src|href)=["']?\/([^/"'\s>?#][^"'\s>?#]*\.\w+)/g)].map((m) => m[1]); // archivos pedidos desde la raíz
  const estan = (rutas: string[]) => rutas.filter((r) => existsSync(join(carpeta, r))).length;
  for (const sub of new Set(pide.filter((r) => r.includes("/")).map((r) => r.split("/")[0]))) {
    // vive ahí si, quitándola, aparecen más archivos de los que se encuentran tal cual
    if (!existsSync(join(carpeta, sub)) && estan(pide.filter((r) => r.startsWith(`${sub}/`)).map((r) => r.slice(sub.length + 1))) > estan(pide)) return sub;
  }
  return "";
}

/** Una dirección del HTML con sus signos de verdad: «Pan_&amp;_vino.pdf» es «Pan_&_vino.pdf». */
const sinCodigos = (u: string) => u.replace(/&quot;|&#34;/g, '"').replace(/&#39;|&#x27;|&apos;/gi, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#38;|&amp;/g, "&");

/** Direcciones que atiende el alojamiento (fotos a medida de Netlify, Vercel o Cloudflare): solo existen al publicar. */
const LO_PONE_EL_ALOJAMIENTO = /^\/?(?:\.netlify|_vercel|cdn-cgi)\//;

export function recursosRotos(carpeta: string, paginas: string[]): Problema[] {
  const problemas: Problema[] = [];
  const sub = subcarpetaDe(carpeta);
  for (const pagina of paginas) {
    const ruta = join(carpeta, pagina);
    if (!existsSync(ruta)) {
      continue; // la página ya no existe (p. ej. una noticia pasada a borrador): no es un fallo por sí mismo
    }
    const html = readFileSync(ruta, "utf-8");
    const urls = new Set<string>();
    for (const m of html.matchAll(/\s(?:src|href|data-src|poster)="([^"]+)"/g)) urls.add(m[1]);
    for (const m of html.matchAll(/\ssrcset="([^"]+)"/g)) m[1].split(",").forEach((s) => urls.add(s.trim().split(/\s+/)[0]));
    for (const u of [...urls].map(sinCodigos)) {
      if (/^(https?:|mailto:|tel:|data:|#|\/\/[^/]+\.|javascript:)/.test(u) || !u) continue;
      const sinQuery = legible(u.split(/[?#]/)[0]);
      // «/img/x.jpg» va desde la raíz de la web; «img/x.jpg» o «../x.jpg», desde la carpeta de la página
      const desdeLaRaiz = sub && sinQuery.startsWith(`/${sub}/`) ? sinQuery.slice(sub.length + 2) : sub ? sinQuery : sinQuery.slice(1); // con subcarpeta, «/foto.jpg» se sale de la web
      const limpia = sinQuery.startsWith("/") ? desdeLaRaiz : posix.normalize(posix.join(posix.dirname(pagina), sinQuery));
      if (LO_PONE_EL_ALOJAMIENTO.test(limpia)) continue;
      if (!limpia || !/\.(jpe?g|png|webp|avif|gif|svg|css|js|woff2?|pdf|mp4)$/i.test(limpia)) continue;
      if (limpia.startsWith("/") || !existsSync(join(carpeta, limpia)))
        problemas.push({ tipo: "recurso-roto", firma: `recurso-roto: ${tipoDePagina(pagina)} enlaza un archivo que no existe`, detalle: `${pagina} → ${limpia}` });
    }
  }
  return problemas;
}

// ---------- 4 a 7. Mirar las páginas en un navegador ----------
const TIPOS: Record<string, string> = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2" };

/** Servidor local que imita a Cloudflare: /pintura sirve pintura.html. */
export function servir(carpeta: string): Promise<{ server: Server; url: string }> {
  const sub = subcarpetaDe(carpeta);
  const server = createServer((req, res) => {
    let ruta = legible((req.url ?? "/").split("?")[0]);
    if (sub && `${ruta}/`.startsWith(`/${sub}/`)) ruta = ruta.slice(sub.length + 1) || "/";
    let p = join(carpeta, ruta);
    if (existsSync(p) && statSync(p).isDirectory()) p = join(p, "index.html");
    if (!existsSync(p) && existsSync(p + ".html")) p += ".html";
    // «/../secreto.txt»: lo que queda fuera de la carpeta de la web no se entrega
    if (!existsSync(p) || relative(carpeta, p).startsWith("..")) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { "content-type": TIPOS[extname(p).toLowerCase()] ?? "application/octet-stream" });
    createReadStream(p).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve({ server, url: `http://127.0.0.1:${(server.address() as any).port}` })));
}

// Se manda al navegador como texto (tsx añade ayudas al compilar funciones que el navegador no tiene).
// Muchas webs ponen «overflow-x: clip» en html/body: la barra horizontal no sale, pero lo que se pasa
// del borde se corta y no se ve. Por eso no basta con mirar el ancho de la página: se busca cualquier
// texto o foto visible que acabe fuera de la pantalla. Lo que está dentro de un carrusel que se
// desliza (overflow-x: auto/scroll) no cuenta, porque está fuera a propósito.
const MEDIR = String.raw`(() => {
          const ancho = document.documentElement.clientWidth;
          // todos los que se salen, uno por tipo («p.gris», «img.deco»): con solo el primero, un adorno que ya se
          // salía tapaba al texto que acaba de escribir el cliente (prueba con usuarios, 23-12)
          const fuera = [];
          const visible = (el) => {
            const st = getComputedStyle(el);
            return st.visibility !== "hidden" && st.display !== "none" && Number(st.opacity) > 0;
          };
          for (const el of Array.from(document.body.querySelectorAll("*")).reverse()) {
            const conTexto = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim());
            if (!conTexto && el.tagName !== "IMG") continue;
            const caja = el.getBoundingClientRect();
            // el texto puede salirse de su caja (una caja de bloque mide lo que la pantalla aunque el texto
            // siga de largo, con nowrap o una palabra sin espacios): se mide el propio texto, no la caja. Y al revés:
            // un texto largo ensancha la columna y las cajas de al lado se salen, pero su texto se lee entero
            let b = conTexto ? { left: caja.left, right: 0, width: caja.width, height: caja.height } : caja;
            if (conTexto) {
              const r = document.createRange();
              for (const n of el.childNodes) {
                if (n.nodeType !== 3 || !n.textContent.trim()) continue;
                r.selectNodeContents(n);
                const t = r.getBoundingClientRect();
                if (t.right > b.right) b = { left: Math.min(b.left, t.left), right: t.right, width: caja.width, height: caja.height };
              }
            }
            if (b.width === 0 || b.height === 0 || b.right <= ancho + 1) continue;
            if (b.left >= ancho) continue; // entero fuera: es un menú o una diapositiva escondida, no un desborde
            let anc = el, dentroDeCarrusel = false, oculto = !visible(el);
            while (!oculto && (anc = anc.parentElement) && anc !== document.documentElement) {
              const st = getComputedStyle(anc);
              if (["auto", "scroll"].includes(st.overflowX)) { dentroDeCarrusel = true; break; }
              if (!visible(anc)) oculto = true;
            }
            // texto cortado a propósito dentro de su caja («…», overflow: hidden): no se sale de la pantalla
            // (no cuentan html, body ni una sección tan ancha como la pantalla: si cortan ellos, es justo el desborde que
            // se busca)
            if (b.right > caja.right + 1) for (let a = el; a && a !== document.body && a !== document.documentElement; a = a.parentElement) {
              const st = getComputedStyle(a);
              const c = a.getBoundingClientRect();
              if (["hidden", "clip"].includes(st.overflowX) && c.right <= ancho + 1 && (a === el || c.width < ancho * 0.95)) { oculto = true; break; }
            }
            if (dentroDeCarrusel || oculto) continue;
            const culpable = el.tagName.toLowerCase() + (typeof el.className === "string" && el.className.trim() ? "." + el.className.trim().split(/\s+/)[0] : "");
            const exceso = Math.round(b.right - ancho);
            const ya = fuera.findIndex((x) => x.culpable === culpable), n = ya < 0 ? fuera.length : ya;
            if (ya >= 0 && fuera[ya].exceso >= exceso) continue; // de cada tipo, el que más se sale
            document.querySelector('[data-torpe-culpable="' + n + '"]')?.removeAttribute("data-torpe-culpable");
            el.setAttribute("data-torpe-culpable", n); // para localizar.ts
            const trozo = el.tagName === "IMG" ? "foto " + (el.getAttribute("src") || "") : (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 80);
            fuera[n] = { culpable, trozo, exceso };
          }
          const texto = document.body.innerText;
          const raro = (texto.match(/\b(None|undefined|NaN)\b|\[object Object\]|(?<![\w-])null(?![\w-])/) ?? [])[0] ?? "";
          // fotos visibles ya cargadas: tamaño real, tamaño de la caja y cómo se ajustan (lo cuenta recorte.ts)
          const fotos = Array.from(document.images).filter((i) => i.complete && i.naturalWidth && i.offsetWidth && visible(i))
            .map((i) => ({ src: i.getAttribute("src") || "", nw: i.naturalWidth, nh: i.naturalHeight, w: i.offsetWidth, h: i.offsetHeight, ajuste: getComputedStyle(i).objectFit }));
          return { fuera, raro, fotos };
        })()`;

/** Páginas abiertas a la vez. Casi todo el tiempo es esperar a que terminen de cargar, así que se espera por varias. */
const A_LA_VEZ = 4;

export async function mirarEnNavegador(browser: Browser, url: string, paginas: string[]): Promise<Problema[]> {
  const todos: Problema[] = [];
  for (const [nombrePantalla, viewport] of Object.entries(PANTALLAS)) {
    const ctx = await browser.newContext({ viewport, reducedMotion: "reduce" });
    const porPagina: Problema[][] = paginas.map(() => []); // cada página con los suyos, para que el orden no dependa de cuál acabe antes
    let siguiente = 0;
    const mirarUna = async (i: number) => {
      const pagina = paginas[i], problemas = porPagina[i];
      const page = await ctx.newPage();
      // Si un programa de fuera no carga (la red falla un momento), la página se queja de que le falta («hljs is
      // not defined»). Eso no lo ha hecho el cliente: esos errores se quitan al final (blogfolio_v2, 24-12)
      let faltaAlgoDeFuera = false;
      page.on("requestfailed", (r) => { if (r.resourceType() === "script" && !r.url().startsWith(url)) faltaAlgoDeFuera = true; });
      page.on("pageerror", (e) => problemas.push({ tipo: "error-js", // sin «http://127.0.0.1:43403»: el puerto cambia en cada prueba y el mismo error parecería otro
        firma: `error-js: ${tipoDePagina(pagina)}: ${e.message.split("\n")[0].replaceAll(url, "").slice(0, 90)}`, detalle: e.message.slice(0, 300) }));
      // lo que la página pide al abrirse (fotos o datos que pone el JavaScript, como en Tierra Llana) y no existe:
      // en las webs que se generan esto ya lo ve recursosRotos() en el HTML; aquí sale aunque no esté en el HTML
      page.on("response", (res) => {
        const tipo = res.request().resourceType();
        if (res.status() === 404 && res.url().startsWith(url) && ["image", "media", "script", "stylesheet", "font", "fetch", "xhr"].includes(tipo)) {
          const ruta = legible(res.url().slice(url.length + 1).split("?")[0]);
          if (!LO_PONE_EL_ALOJAMIENTO.test(ruta)) problemas.push({ tipo: "recurso-roto", firma: `recurso-roto: ${tipoDePagina(pagina)} enlaza un archivo que no existe`, detalle: `${pagina} → ${ruta}` });
        }
      });
      page.on("dialog", async (d) => {
        problemas.push({ tipo: "ejecuta-codigo", firma: "ejecuta-codigo: un texto del panel se ejecuta como código en la página", detalle: `aviso «${d.message()}»` });
        await d.dismiss().catch(() => {});
      });
      try {
        await page.goto(`${url}/${pagina.replace(/(^|\/)index\.html$/, "$1")}`, { waitUntil: "load", timeout: 30_000 });
        await page.waitForTimeout(400);
        // las fotos que cargan tarde («lazy», solo al bajar) se piden ya, para ver si existen
        if (await page.evaluate(`(() => { const l = [...document.querySelectorAll('img[loading="lazy"]')]; l.forEach((i) => (i.loading = "eager")); return l.length; })()`)) await page.waitForTimeout(400);
        const r = (await page.evaluate(MEDIR)) as { fuera: { culpable: string; exceso: number; trozo: string }[]; raro: string; fotos: FotoMedida[] };
        for (const f of fotosRecortadas(r.fotos))
          problemas.push({ tipo: "foto-recortada", firma: `foto-recortada: ${tipoDePagina(pagina)} en ${nombrePantalla} (${f.src})`, detalle: `${f.src} · se corta el ${f.oculto} % de la foto · ${pagina}` });
        for (const [i, f] of r.fuera.entries()) {
          const arreglo = String(await page.evaluate(localizar(i)).catch(() => "")) || undefined;
          problemas.push({ tipo: "se-sale", firma: `se-sale: ${tipoDePagina(pagina)} en ${nombrePantalla} (${f.culpable})`, detalle: `${f.exceso}px fuera de la pantalla · ${pagina} · «${f.trozo}»`, arreglo });
        }
        if (r.raro) problemas.push({ tipo: "texto-tecnico", firma: `texto-tecnico: «${r.raro}» en ${tipoDePagina(pagina)}`, detalle: r.raro });
      } catch (e: any) {
        problemas.push({ tipo: "no-carga", firma: `no-carga: ${tipoDePagina(pagina)}`, detalle: String(e.message).slice(0, 200) });
      }
      await page.close();
      if (faltaAlgoDeFuera) porPagina[i] = problemas.filter((p) => p.tipo !== "error-js" || !/is not defined/.test(p.detalle));
    };
    await Promise.all(Array.from({ length: Math.min(A_LA_VEZ, paginas.length) }, async () => {
      while (siguiente < paginas.length) await mirarUna(siguiente++);
    }));
    await ctx.close();
    todos.push(...porPagina.flat());
  }
  return todos;
}

/**
 * Un texto largo puede sacar de la pantalla varias cosas de la misma página: se cuenta una vez. Se nombra la que lleva
 * lo que ha escrito el cliente («suyos»), si está: con el texto de otro no sabría qué tiene que acortar.
 */
export function unaVezPorPantalla(ps: Problema[], suyos: string[] = []): Problema[] {
  const sitio = (p: Problema) => p.firma.replace(/ \([^()]*\)$/, ""); // «se-sale: index.html en movil (p.gris)», sin el elemento
  const esSuyo = (p: Problema) => suyos.some((t) => t.length >= 6 && p.detalle.includes(t));
  return ps.filter((p) => {
    if (p.tipo !== "se-sale") return true;
    const delSitio = ps.filter((q) => q.tipo === "se-sale" && sitio(q) === sitio(p));
    return p === (delSitio.find(esSuyo) ?? delSitio[0]);
  });
}

/** Quita repetidos (el mismo fallo en móvil y ordenador cuenta como dos firmas distintas a propósito). */
export function unicos(ps: Problema[]): Problema[] {
  const vistos = new Map<string, Problema>();
  for (const p of ps) if (!vistos.has(p.firma)) vistos.set(p.firma, p);
  return [...vistos.values()];
}

/**
 * Para agrupar fallos, una noticia o un proyecto concreto cuentan como «su tipo de página»:
 * noticias/feria-de-productos/index.html y noticias/feria.html → noticias/*. Así el mismo fallo en dos noticias
 * es uno solo. «carta/index.html» es una página suelta y se queda con su nombre.
 */
export function tipoDePagina(pagina: string): string {
  const partes = pagina.split("/");
  return partes.length >= 3 || (partes.length === 2 && partes[1] !== "index.html") ? `${partes[0]}/*` : pagina;
}

/** Huella de cada página HTML generada, para saber cuáles cambian con cada prueba. */
export function huellas(carpetaSalida: string): Map<string, string> {
  const h = new Map<string, string>();
  const recorrer = (dir: string) => {
    if (!existsSync(dir)) return;
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.name === "node_modules" || e.name === ".git") continue;
      const ruta = join(dir, e.name);
      if (e.isDirectory()) recorrer(ruta);
      else if (e.name.endsWith(".html")) h.set(relative(carpetaSalida, ruta).split("\\").join("/"), createHash("md5").update(readFileSync(ruta)).digest("hex"));
    }
  };
  recorrer(carpetaSalida);
  return h;
}

/**
 * Qué páginas abrir en el navegador tras un cambio. Si la web se genera, las que han cambiado (las del
 * panel de «paginas» primero). Si no se genera (HTML ya hecho que lee los datos al abrirse, como Tierra
 * Llana), el HTML no cambia nunca: se miran sus páginas principales, que son las que leen los datos.
 */
export function paginasQueMirar(cfg: { construir: string; paginas?: string[]; maxPaginas?: number }, base: Map<string, string>, ahora: Map<string, string>): string[] {
  const max = cfg.maxPaginas ?? 6;
  if (!cfg.construir.trim()) return (cfg.paginas ?? ["index.html"]).slice(0, max);
  const cambiadas = [...ahora].filter(([p, h]) => base.get(p) !== h).map(([p]) => p);
  const prioridad = (p: string) => (cfg.paginas?.includes(p) ? 0 : 1);
  // se genera, pero ningún HTML cambia: los datos los lee la página al abrirse (o el cambio no se ve en ningún sitio)
  if (!cambiadas.length) return (cfg.paginas ?? ["index.html"]).slice(0, max);
  return cambiadas.sort((a, b) => prioridad(a) - prioridad(b) || a.localeCompare(b)).slice(0, max);
}
