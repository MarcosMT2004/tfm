// El detector: genera la web y mira si está rota. Solo busca fallos que se pueden medir sin opinar
// sobre el diseño:
//   1. no-publica      → la orden que genera la web falla (la publicación se para entera).
//   2. despliegue      → un archivo publicado pasa del límite del alojamiento (Cloudflare: 25 MB).
//   3. recurso-roto    → una página apunta a una foto, CSS o JS que no existe.
//   4. se-sale         → algo se sale por el lateral de la pantalla (aparece barra horizontal).
//   5. texto-tecnico   → se ve «None», «undefined», «null», «NaN» o «[object Object]».
//   6. ejecuta-codigo  → un texto del panel ejecuta código en la página (salta un aviso del navegador).
//   7. error-js        → la página lanza un error de JavaScript.
import { execFile } from "node:child_process";
import { createServer, Server } from "node:http";
import { existsSync, readFileSync, readdirSync, statSync, createReadStream } from "node:fs";
import { extname, join, relative } from "node:path";
import { Browser } from "playwright";
import { ConfigWeb } from "./config.js";

export interface Problema {
  tipo: string;
  firma: string; // lo que identifica el fallo: dos problemas con la misma firma son el mismo fallo
  detalle: string;
}

export const PANTALLAS = { movil: { width: 390, height: 844 }, ordenador: { width: 1366, height: 900 } };

// ---------- 1. Generar la web ----------
export function construir(carpeta: string, orden: string): Promise<{ ok: boolean; salida: string; ms: number }> {
  const t = Date.now();
  return new Promise((resolve) => {
    execFile("bash", ["-c", orden], { cwd: carpeta, timeout: 180_000, maxBuffer: 20 * 1024 * 1024 }, (err, stdout, stderr) =>
      resolve({ ok: !err, salida: stdout + stderr, ms: Date.now() - t }),
    );
  });
}

/** Resume un error de Python en una firma: tipo de error y línea del código donde salta. */
export function firmaDeError(salida: string): string {
  const lineas = salida.trim().split("\n");
  const ultima = lineas[lineas.length - 1] ?? "";
  const tipo = (ultima.match(/^([\w.]+(Error|Exception|Warning)\w*)/) ?? [, ultima.replace(/«[^»]*»?/g, "«…»").slice(0, 80)])[1];
  const sitios = [...salida.matchAll(/File "([^"]+)", line (\d+)/g)].filter((m) => !m[1].includes("/lib/python"));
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
      const rel = relative(carpeta, ruta);
      if (ignorar.some((re) => re.test(rel)) || e.name === ".git" || e.name === "node_modules") continue;
      if (e.isDirectory()) recorrer(ruta);
      else if (statSync(ruta).size > limite)
        problemas.push({ tipo: "despliegue", firma: `despliegue: archivo de más de ${cfg.limiteArchivoMB} MB`, detalle: `${rel} (${(statSync(ruta).size / 1048576).toFixed(1)} MB)` });
    }
  };
  recorrer(carpeta);
  return problemas;
}

// ---------- 3. Enlaces a archivos que no existen (se mira el HTML generado) ----------
export function recursosRotos(carpeta: string, paginas: string[]): Problema[] {
  const problemas: Problema[] = [];
  for (const pagina of paginas) {
    const ruta = join(carpeta, pagina);
    if (!existsSync(ruta)) {
      problemas.push({ tipo: "no-publica", firma: `no se genera ${pagina}`, detalle: pagina });
      continue;
    }
    const html = readFileSync(ruta, "utf-8");
    const urls = new Set<string>();
    for (const m of html.matchAll(/\s(?:src|href|data-src|poster)="([^"]+)"/g)) urls.add(m[1]);
    for (const m of html.matchAll(/\ssrcset="([^"]+)"/g)) m[1].split(",").forEach((s) => urls.add(s.trim().split(/\s+/)[0]));
    for (const u of urls) {
      if (/^(https?:|mailto:|tel:|data:|#|\/\/|javascript:)/.test(u) || !u) continue;
      const limpia = decodeURIComponent(u.split(/[?#]/)[0]).replace(/^\//, "");
      if (!limpia || !/\.(jpe?g|png|webp|avif|gif|svg|css|js|woff2?|pdf|mp4)$/i.test(limpia)) continue;
      if (!existsSync(join(carpeta, limpia)))
        problemas.push({ tipo: "recurso-roto", firma: `recurso-roto: ${pagina} enlaza un archivo que no existe`, detalle: limpia });
    }
  }
  return problemas;
}

// ---------- 4 a 7. Mirar las páginas en un navegador ----------
const TIPOS: Record<string, string> = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2" };

/** Servidor local que imita a Cloudflare: /pintura sirve pintura.html. */
export function servir(carpeta: string): Promise<{ server: Server; url: string }> {
  const server = createServer((req, res) => {
    let p = join(carpeta, decodeURIComponent((req.url ?? "/").split("?")[0]));
    if (existsSync(p) && statSync(p).isDirectory()) p = join(p, "index.html");
    if (!existsSync(p) && existsSync(p + ".html")) p += ".html";
    if (!existsSync(p)) {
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
          // Muchas webs ponen «overflow-x: clip» en html/body: la barra horizontal no sale, pero lo que se pasa
          // del borde se corta y no se ve. Por eso no basta con mirar el ancho de la página: se busca cualquier
          // texto o foto visible que acabe fuera de la pantalla. Lo que está dentro de un carrusel que se
          // desliza (overflow-x: auto/scroll) no cuenta, porque está fuera a propósito.
          const ancho = document.documentElement.clientWidth;
          let culpable = "", exceso = 0;
          const visible = (el) => {
            const st = getComputedStyle(el);
            return st.visibility !== "hidden" && st.display !== "none" && Number(st.opacity) > 0;
          };
          for (const el of Array.from(document.body.querySelectorAll("*")).reverse()) {
            const conTexto = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim());
            if (!conTexto && el.tagName !== "IMG") continue;
            const b = el.getBoundingClientRect();
            if (b.width === 0 || b.height === 0 || b.right <= ancho + 1) continue;
            if (b.left >= ancho) continue; // entero fuera: es un menú o una diapositiva escondida, no un desborde
            let anc = el, dentroDeCarrusel = false, oculto = !visible(el);
            while (!oculto && (anc = anc.parentElement) && anc !== document.documentElement) {
              const st = getComputedStyle(anc);
              if (["auto", "scroll"].includes(st.overflowX)) { dentroDeCarrusel = true; break; }
              if (!visible(anc)) oculto = true;
            }
            if (dentroDeCarrusel || oculto) continue;
            culpable = el.tagName.toLowerCase() + (typeof el.className === "string" && el.className.trim() ? "." + el.className.trim().split(/\s+/)[0] : "");
            exceso = Math.round(b.right - ancho);
            break;
          }
          const texto = document.body.innerText;
          const raro = (texto.match(/\b(None|undefined|NaN)\b|\[object Object\]|(?<![\w-])null(?![\w-])/) ?? [])[0] ?? "";
          return { sale: !!culpable, culpable, raro, ancho: exceso };
        })()`;

export async function mirarEnNavegador(browser: Browser, url: string, paginas: string[]): Promise<Problema[]> {
  const problemas: Problema[] = [];
  for (const [nombrePantalla, viewport] of Object.entries(PANTALLAS)) {
    const ctx = await browser.newContext({ viewport, reducedMotion: "reduce" });
    for (const pagina of paginas) {
      const page = await ctx.newPage();
      page.on("pageerror", (e) => problemas.push({ tipo: "error-js", firma: `error-js: ${pagina}: ${e.message.split("\n")[0].slice(0, 90)}`, detalle: e.message.slice(0, 300) }));
      page.on("dialog", async (d) => {
        problemas.push({ tipo: "ejecuta-codigo", firma: "ejecuta-codigo: un texto del panel se ejecuta como código en la página", detalle: `aviso «${d.message()}»` });
        await d.dismiss().catch(() => {});
      });
      try {
        await page.goto(`${url}/${pagina === "index.html" ? "" : pagina}`, { waitUntil: "load", timeout: 30_000 });
        await page.waitForTimeout(400);
        const r = (await page.evaluate(MEDIR)) as { sale: boolean; culpable: string; raro: string; ancho: number };
        if (r.sale) problemas.push({ tipo: "se-sale", firma: `se-sale: ${pagina} en ${nombrePantalla} (${r.culpable || "?"})`, detalle: `${r.ancho}px fuera de la pantalla` });
        if (r.raro) problemas.push({ tipo: "texto-tecnico", firma: `texto-tecnico: «${r.raro}» en ${pagina}`, detalle: r.raro });
      } catch (e: any) {
        problemas.push({ tipo: "no-carga", firma: `no-carga: ${pagina}`, detalle: String(e.message).slice(0, 200) });
      }
      await page.close();
    }
    await ctx.close();
  }
  return problemas;
}

/** Quita repetidos (el mismo fallo en móvil y ordenador cuenta como dos firmas distintas a propósito). */
export function unicos(ps: Problema[]): Problema[] {
  const vistos = new Map<string, Problema>();
  for (const p of ps) if (!vistos.has(p.firma)) vistos.set(p.firma, p);
  return [...vistos.values()];
}
