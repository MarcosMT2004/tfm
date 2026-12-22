// ¿Hace falta el Guardián, o basta con lo que ya existe? Los mismos cambios (comparativa-casos.ts) pasan por
// cinco formas de revisar una web:
//   generar  · que la web se genere sin error: es lo único que mira GitHub o Cloudflare si no se añade nada
//   enlaces  · un buscador de enlaces y fotos rotas
//   html     · un validador de HTML (html-validate)
//   capturas · comparar capturas de antes y después, como hacen Percy o Chromatic
//   guardian · el Guardián
// «Avisa» = la herramienta dice algo nuevo, que no decía de la web publicada. En el Guardián cuenta igual
// frenar que publicar con aviso.
//
//   npx tsx src/estudio/comparativa.ts [--web demo] [--salida resultados/comparativa] [--solo-guardian]
//
// --solo-guardian: repite solo el Guardián, tras cambiarlo, y deja lo de las demás (tardan mucho más). Lo que
// decía la primera vez se guarda aparte (guardianAntes): esa es la medida limpia, porque después se arregló
// mirando estos mismos casos.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, extname, join, resolve } from "node:path";
import { chromium, type Browser } from "playwright";
import { leerConfig } from "../cliente-torpe/config.js";
import { construir, servir } from "../cliente-torpe/detector.js";
import { prepararFotosRaras } from "../cliente-torpe/imagenes.js";
import { leerDatos } from "../cliente-torpe/datos.js";
import { CASOS, WEBS, type WebDeComparar } from "./comparativa-casos.js";
import { type Fila, type Mirada, novedades, sinDatosPersonales } from "./comparativa-cuentas.js";

const VALIDADOR = "html-validate@11.30.0"; // con npx: solo hace falta para repetir este estudio
const arg = (n: string) => (process.argv.includes(`--${n}`) ? process.argv[process.argv.indexOf(`--${n}`) + 1] : undefined);

/** Abre las páginas como un visitante: apunta lo que no carga, los enlaces rotos y una captura en móvil y en ordenador. */
async function mirar(b: Browser, carpeta: string, paginas: string[], sinGenerar: boolean): Promise<Mirada> {
  const s = await servir(carpeta);
  const m: Mirada = { rotos: [], html: {}, capturas: {} };
  try {
    for (const [ancho, alto] of [[390, 844], [1280, 800]]) {
      for (const p of paginas) {
        const page = await b.newPage({ viewport: { width: ancho, height: alto }, reducedMotion: "reduce" });
        page.on("response", (r) => r.status() >= 400 && r.url().startsWith(s.url) && m.rotos.push(r.url().slice(s.url.length)));
        await page.route((u) => u.origin !== s.url, (r) => r.abort()); // nada de fuera: el resultado no depende de internet
        await page.goto(`${s.url}/${p}`, { waitUntil: "load" });
        // se baja hasta el final para que carguen las fotos que esperan a verse
        await page.evaluate("(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 30)); } scrollTo(0, 0); await new Promise((r) => setTimeout(r, 400)); })()");
        m.capturas[`${p} ${ancho}`] = (await page.screenshot({ fullPage: true, animations: "disabled" })).toString("base64");
        if (ancho === 390) {
          m.html[p] = sinGenerar ? await page.content() : readFileSync(join(carpeta, p), "utf-8");
          const enlaces = (await page.evaluate("[...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href'))")) as string[];
          for (const e of new Set(enlaces)) if (await enlaceRoto(e, `${s.url}/${p}`, s.url)) m.rotos.push(e);
        }
        await page.close();
      }
    }
  } finally {
    s.server.close();
  }
  return m;
}

/** Un enlace de la propia web que no existe, o uno que ni siquiera es una dirección. Los de fuera no se abren. */
async function enlaceRoto(href: string, pagina: string, web: string): Promise<boolean> {
  if (!URL.canParse(href, pagina)) return true;
  const u = new URL(href, pagina);
  if (u.protocol === "mailto:") return !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(decodeURIComponent(u.pathname));
  if (["tel:", "sms:", "whatsapp:", "data:"].includes(u.protocol)) return false;
  if (!["http:", "https:"].includes(u.protocol)) return true;
  return u.origin === web && (await fetch(u)).status >= 400;
}

/** Tanto por uno de puntos distintos entre dos capturas (1 si cambia el tamaño). */
async function distintas(b: Browser, a: string, d: string): Promise<number> {
  if (a === d) return 0;
  const page = await b.newPage();
  const r = await page.evaluate(`(async () => {
    const leer = async (b64) => { const i = new Image(); i.src = "data:image/png;base64," + b64; await i.decode(); const c = new OffscreenCanvas(i.width, i.height); const x = c.getContext("2d"); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height); };
    const [a, d] = [await leer(${JSON.stringify(a)}), await leer(${JSON.stringify(d)})];
    if (a.width !== d.width || a.height !== d.height) return 1;
    let n = 0;
    for (let i = 0; i < a.data.length; i += 4) if (Math.abs(a.data[i] - d.data[i]) + Math.abs(a.data[i + 1] - d.data[i + 1]) + Math.abs(a.data[i + 2] - d.data[i + 2]) > 30) n++;
    return n / (a.data.length / 4);
  })()`);
  await page.close();
  return r as number;
}

/** Errores del validador, contados por regla. */
function validar(html: Record<string, string>, tmp: string): string[] {
  const dir = join(tmp, "html");
  for (const x of [dir, `${dir}.json`]) rmSync(x, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  Object.entries(html).forEach(([p, h]) => writeFileSync(join(dir, p.replaceAll("/", "_")), h));
  const r = spawnSync("npx", ["-y", VALIDADOR, "-f", `json=${dir}.json`, dir], { encoding: "utf-8", shell: process.platform === "win32" });
  if (!existsSync(`${dir}.json`)) throw new Error(`El validador no ha funcionado: ${r.stderr.slice(0, 300)}`);
  return JSON.parse(readFileSync(`${dir}.json`, "utf-8")).flatMap((f: any) => f.messages.map((m: any) => m.ruleId));
}

/** La foto de la web, del revés: una foto buena, nueva y de la misma forma. */
async function fotoBuena(b: Browser, w: WebDeComparar, fotos: string) {
  const actual = String((w.foto.slice(1) as (string | number)[]).reduce((o: any, k) => o[k], leerDatos(join(w.copia, w.foto[0]), "json"))).replace(/^\//, "");
  const page = await b.newPage();
  const b64 = await page.evaluate(`(async () => { const i = new Image(); i.src = "data:image/${extname(actual) === ".png" ? "png" : "jpeg"};base64,${readFileSync(existsSync(join(w.copia, actual)) ? join(w.copia, actual) : join(w.copia, w.carpetaFotos, basename(actual))).toString("base64")}"; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const x = c.getContext("2d"); x.scale(-1, 1); x.drawImage(i, -i.width, 0); return c.toDataURL("image/jpeg", 0.85).split(",")[1]; })()`);
  writeFileSync(join(fotos, "buena.jpg"), Buffer.from(b64 as string, "base64"));
  await page.close();
}

/** Lo que dice el Guardián de verdad, el mismo que corre en GitHub. */
function pasarGuardian(w: WebDeComparar, trabajo: string, tmp: string, caso: string): Pick<Fila, "guardian" | "frenado" | "motivo"> {
  const json = join(tmp, "guardian.json");
  rmSync(json, { force: true });
  const g = spawnSync(process.execPath, [resolve("node_modules/tsx/dist/cli.mjs"), "src/guardian/main.ts", "--web", w.web, "--antes", w.copia, "--despues", trabajo, "--json", json], { encoding: "utf-8", maxBuffer: 1e9 });
  if (!existsSync(json)) throw new Error(`${w.id} · ${caso}: el Guardián no ha terminado\n${g.stderr.slice(-600)}`);
  const r = JSON.parse(readFileSync(json, "utf-8"));
  return { guardian: r.veredicto === "frenado" || r.avisos.length > 0, frenado: r.veredicto === "frenado", motivo: r.avisos.map((a: any) => sinDatosPersonales(`${a.donde}: ${a.que}`)) };
}

async function comparar(w: WebDeComparar, b: Browser, salida: string): Promise<Fila[]> {
  const cfg = leerConfig(w.web);
  const paginas = cfg.paginas ?? ["index.html"];
  const sinGenerar = !cfg.construir.trim();
  const tmp = resolve("resultados/tmp/comparativa", w.id);
  const [antes, trabajo] = [join(tmp, "antes"), join(tmp, "trabajo")];
  rmSync(tmp, { recursive: true, force: true });
  const fotos = await prepararFotosRaras(resolve("resultados/tmp/fotos-raras"));
  await fotoBuena(b, w, fotos);
  const copiar = (d: string, sin?: RegExp) => cpSync(w.copia, d, { recursive: true, verbatimSymlinks: true, filter: (s) => !/node_modules|[\\/]\.git$/.test(s) && !sin?.test(s) });
  copiar(antes);
  copiar(trabajo);
  const previas: Fila[] = process.argv.includes("--solo-guardian") ? JSON.parse(readFileSync(join(salida, `${w.id}.json`), "utf-8")) : [];
  await construir(antes, cfg.construir);
  const base = previas.length ? { rotos: [], html: {}, capturas: {} } : await mirar(b, join(antes, cfg.salida), paginas, sinGenerar);
  const htmlBase = previas.length ? [] : validar(base.html, tmp);
  // una web puede no pintarse dos veces igual: lo que cambia sola no cuenta (se mira dos veces antes de empezar)
  const otra = previas.length ? base : await mirar(b, join(antes, cfg.salida), paginas, sinGenerar);
  const ruido: Record<string, number> = {};
  for (const k of Object.keys(base.capturas)) ruido[k] = await distintas(b, base.capturas[k], otra.capturas[k]);
  const filas: Fila[] = [];
  for (const caso of CASOS.filter((c) => !c.vale || c.vale(w))) {
    copiar(trabajo, /[\\/]img$/); // las fotos no se vuelven a copiar: solo se quita la que subió el caso anterior
    const subidas = join(trabajo, w.carpetaFotos);
    if (existsSync(subidas)) for (const f of readdirSync(subidas)) if (f.startsWith("nueva-")) rmSync(join(subidas, f));
    caso.editar(trabajo, w, fotos);
    const g = pasarGuardian(w, trabajo, tmp, caso.id);
    const anterior = previas.find((f) => f.caso === caso.id);
    if (anterior) {
      filas.push({ ...anterior, ...g, guardianAntes: anterior.guardianAntes ?? anterior.guardian });
      console.log(`${w.id} · ${caso.id} (${caso.malo ? "malo" : "normal"}): el Guardián ${g.guardian ? "avisa" : "no dice nada"}`);
      continue;
    }
    const generada = (await construir(trabajo, cfg.construir)).ok;
    const m = generada ? await mirar(b, join(trabajo, cfg.salida), paginas, sinGenerar) : undefined;
    let peor = 0;
    if (m) for (const k of Object.keys(m.capturas)) peor = Math.max(peor, (await distintas(b, base.capturas[k], m.capturas[k])) - ruido[k]);
    const fila: Fila = {
      web: w.id, caso: caso.id, malo: caso.malo, reserva: w.reserva,
      generar: !generada,
      // si la web no se genera, las demás no llegan a mirar nada: el fallo ya se ha visto
      enlaces: !m || novedades(base.rotos, m.rotos).length > 0,
      html: !m || novedades(htmlBase, validar(m.html, tmp)).length > 0,
      capturas: !m || peor > 0.0001,
      ...g,
      detalle: m ? { rotos: novedades(base.rotos, m.rotos), distinto: Number(peor.toFixed(4)) } : undefined,
    };
    filas.push(fila);
    console.log(`${w.id} · ${caso.id} (${caso.malo ? "malo" : "normal"}): ${["generar", "enlaces", "html", "capturas", "guardian"].filter((k) => (fila as any)[k]).join(", ") || "nadie dice nada"}`);
  }
  mkdirSync(salida, { recursive: true });
  writeFileSync(join(salida, `${w.id}.json`), JSON.stringify(filas, null, 1));
  rmSync(tmp, { recursive: true, force: true });
  return filas;
}

async function main() {
  const b = await chromium.launch();
  try {
    for (const w of WEBS.filter((x) => !arg("web") || x.id === arg("web"))) await comparar(w, b, resolve(arg("salida") ?? "resultados/comparativa"));
  } finally {
    await b.close();
  }
}

main();
