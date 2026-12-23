// Ponerle panel a una web de HTML (ronda 10, función 1). La original no se toca: se hace una carpeta nueva con la
// misma web, su panel, el Guardián y todo lo que hace falta para subirla.
//
//   npm run poner-panel -- --origen ../web-bar-pepe --salida ../web-bar-pepe-con-panel --nombre "Bar Pepe" [--informe carpeta]
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import YAML from "yaml";
import { servir } from "../cliente-torpe/detector.js";
import { conAvisoEnElPanel, conEtiqueta } from "../guardian/aviso-web.js";
import { idDe, LEEME, ponerAviso, ponerGuardian, todos } from "../nueva-web.js";
import { type Datos, panelizar } from "./extraer.js";

export interface InformePanel {
  nombre: string;
  salida: string;
  fecha: string;
  paginas: { ruta: string; nombre: string; campos: number; listas: number; fotos: number; igual?: boolean }[];
  panel: any[]; // lo que verá el cliente
  fijos: { pagina: string; texto: string }[];
  sinTocar: string[];
}

/** Lo que no pasa a la web nueva: copias, programas y las claves («.env»), que acabarían publicadas. */
const FUERA = /(^|\/)(node_modules|\.git|\.guardian|\.github|\.vscode|dist|_site)\/|\/\.env[^/]*$/;

/** Por qué no se puede con esta web, o undefined si se puede. */
export function noVale(origen: string): string | undefined {
  if (!existsSync(join(origen, "index.html"))) return "En esa carpeta no hay un index.html. Elige la carpeta donde está la web ya hecha.";
  if (existsSync(join(origen, ".pages.yml"))) return "Esta web ya tiene panel.";
  if (existsSync(join(origen, "_config.yml")) || existsSync(join(origen, "astro.config.mjs"))) return "Esta web se genera con un programa (Jekyll o Astro). Añádela en «Añadir una web», que sabe crear su panel.";
  return undefined;
}

const cuenta = (d: Datos): { campos: number; listas: number; fotos: number } =>
  Object.entries(d).reduce(
    (t, [k, v]) => {
      if (k.startsWith("_")) return t;
      if (typeof v === "string") return { ...t, campos: t.campos + 1, fotos: t.fotos + (/^foto(_grande)?(_\d+)?$/.test(k) ? 1 : 0) };
      const dentro = (Array.isArray(v) ? v : [v]).map(cuenta);
      return { campos: t.campos + dentro.reduce((n, x) => n + x.campos, 0), listas: t.listas + (Array.isArray(v) ? 1 : 0) + dentro.reduce((n, x) => n + x.listas, 0), fotos: t.fotos + dentro.reduce((n, x) => n + x.fotos, 0) };
    },
    { campos: 0, listas: 0, fotos: 0 },
  );

export function ponerPanel(origen: string, salida: string, nombre: string, raiz = "."): InformePanel {
  const pega = noVale(origen);
  if (pega) throw new Error(pega);
  if (existsSync(salida) && readdirSync(salida).length) throw new Error(`${salida} ya tiene archivos: no se pisa nada. Bórrala o cámbiale el nombre si quieres repetirlo.`);
  const archivos = todos(origen).filter((f) => !FUERA.test(`/${f}`));
  const paginas = archivos.filter((f) => /\.html?$/i.test(f));
  if (paginas.length > 200) throw new Error(`La web tiene ${paginas.length} páginas. Con más de 200, el panel no habría quien lo usara.`);
  const r = panelizar(new Map(paginas.map((f) => [f, readFileSync(join(origen, f), "utf-8")])));
  const escribir = (f: string, t: string) => {
    mkdirSync(dirname(join(salida, f)), { recursive: true });
    writeFileSync(join(salida, f), t);
  };
  const json = (d: unknown) => `${JSON.stringify(d, null, 2)}\n`;
  for (const f of archivos)
    if (!paginas.includes(f) && !/^(wrangler\.(jsonc?|toml)|\.assetsignore|\.gitignore|\.DS_Store|README\.md)$/i.test(f)) {
      mkdirSync(dirname(join(salida, "publico", f)), { recursive: true });
      cpSync(join(origen, f), join(salida, "publico", f));
    }
  mkdirSync(join(salida, "publico"), { recursive: true });
  // la línea del aviso con fechas va en cada página; mientras no haya aviso, no se ve nada
  for (const [f, t] of r.plantillas) escribir(`paginas/${f}`, conEtiqueta(f, t, "/aviso.js") ?? t);
  ponerAviso(join(salida, "publico"), raiz);
  for (const [f, d] of Object.entries(r.datos)) if (Object.keys(d).length) escribir(`datos/${f.replace(/\.html?$/i, "").replace(/\//g, "-")}.json`, json(d));
  if (Object.keys(r.general).length) escribir("datos/general.json", json(r.general));
  cpSync(join(raiz, "plantillas/con-panel/build.mjs"), join(salida, "build.mjs"));
  const id = idDe(nombre);
  escribir("wrangler.jsonc", readFileSync(join(raiz, "plantillas/web-nueva/wrangler.jsonc"), "utf-8").replaceAll("{{ID}}", id));
  escribir(".gitignore", "dist/\nnode_modules/\n");
  escribir(".guardian.json", json({ nombre, construir: "node build.mjs", panel: ".pages.yml", salida: "dist", paginas: paginas.filter((p) => p !== "404.html").slice(0, 8), limiteArchivoMB: 25, delicados: ["borrar-paginas"] }));
  const media = { input: `publico/${r.panel.media.input}`, output: r.panel.media.output, extensions: ["jpg", "jpeg", "png", "webp"], rename: "safe" };
  mkdirSync(join(salida, media.input), { recursive: true });
  const panel = `# Panel de edición (Pages CMS: app.pagescms.org), creado a partir de la web. Los nombres («label») se pueden\n# cambiar; los de dentro («name») no, que son los de datos/*.json y los de las marcas de paginas/*.html.\n${YAML.stringify({ media, settings: r.panel.settings, content: r.panel.content }, { lineWidth: 0 })}`;
  escribir(".pages.yml", conAvisoEnElPanel(panel, "publico/aviso.json") ?? panel);
  escribir("LEEME.md", LEEME(nombre, id).replace("creada con `npm run nueva-web`", "con panel puesto por `npm run poner-panel`"));
  ponerGuardian(salida, raiz);
  return {
    nombre,
    salida,
    fecha: new Date().toISOString(),
    paginas: Object.entries(r.datos).map(([ruta, d]) => ({ ruta, nombre: r.panel.content.find((c) => c.path === `datos/${ruta.replace(/\.html?$/i, "").replace(/\//g, "-")}.json`)?.label ?? ruta, ...cuenta(d) })),
    panel: r.panel.content,
    fijos: r.fijos,
    sinTocar: r.sinTocar,
  };
}

/** Abre cada página, la vieja y la nueva: todo tiene que estar en el mismo sitio y medir lo mismo. */
async function comparar(origen: string, nueva: string, paginas: InformePanel["paginas"], portada?: string): Promise<void> {
  const { chromium } = await import("playwright");
  const [a, b] = await Promise.all([servir(resolve(origen)), servir(resolve(nueva))]);
  const navegador = await chromium.launch();
  try {
    // sin JavaScript no hay animaciones ni nada que cambie solo: si las fotos no coinciden, es por el HTML
    const contexto = await navegador.newContext({ javaScriptEnabled: false, reducedMotion: "reduce", viewport: { width: 1280, height: 800 } });
    await contexto.route((u) => u.hostname !== "127.0.0.1", (r) => r.abort());
    const medir = async (url: string) => {
      const p = await contexto.newPage();
      await p.goto(url, { waitUntil: "load" });
      // las fotos que esperan a que bajes («lazy») se piden todas antes de mirar
      await p.evaluate(() => Promise.all([...document.images].map((i) => { i.loading = "eager"; return i.decode().catch(() => {}); })));
      const sitios: number[][] = await p.evaluate(() => [...document.body.querySelectorAll("*:not(script)")].map((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }));
      await p.close();
      return sitios;
    };
    for (const p of paginas.slice(0, 30)) {
      const [antes, despues] = [await medir(`${a.url}/${p.ruta}`), await medir(`${b.url}/${p.ruta}`)];
      // medio punto de margen: el navegador coloca las letras con decimales y ni él mismo lo repite siempre igual
      p.igual = antes.length === despues.length && antes.every((r, i) => r.every((n, j) => Math.abs(n - despues[i][j]) <= 0.5));
      console.log(`${p.ruta}: ${p.igual ? "se ve igual que antes" : "NO se ve igual, mírala"}`);
    }
    if (portada) {
      const p = await contexto.newPage();
      await p.goto(`${b.url}/index.html`, { waitUntil: "load" });
      await p.screenshot({ path: portada, type: "jpeg", quality: 80 });
    }
  } finally {
    await navegador.close();
    a.server.close();
    b.server.close();
  }
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("panelizar/main.ts")) {
  const arg = (n: string) => (process.argv.includes(`--${n}`) ? process.argv[process.argv.indexOf(`--${n}`) + 1] : undefined);
  (async () => {
    const [origen, nombre] = [arg("origen"), arg("nombre")];
    if (!origen || !nombre) throw new Error('Uso: npm run poner-panel -- --origen carpeta --nombre "Bar Pepe" [--salida carpeta]');
    const salida = resolve(arg("salida") ?? `${origen.replace(/[\\/]+$/, "")}-con-panel`);
    const r = ponerPanel(origen, salida, nombre);
    const suma = (k: "campos" | "listas" | "fotos") => r.paginas.reduce((n, p) => n + p[k], 0);
    console.log(`Páginas: ${r.paginas.length}. Campos: ${suma("campos")} (${suma("fotos")} de fotos). Listas: ${suma("listas")}`);
    execFileSync(process.execPath, ["build.mjs"], { cwd: salida, stdio: "inherit" });
    const informe = arg("informe");
    if (informe) mkdirSync(informe, { recursive: true });
    await comparar(origen, join(salida, "dist"), r.paginas, informe && join(informe, "portada.jpg"));
    if (informe) writeFileSync(join(informe, "informe.json"), JSON.stringify(r, null, 2));
    console.log(`Lista en ${salida}`);
  })().catch((e) => {
    console.error((e as Error).message);
    process.exit(1);
  });
}
