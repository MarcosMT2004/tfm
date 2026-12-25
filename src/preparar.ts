// Preparar una web nueva de una vez: averigua cómo se genera, pasa el Cliente Torpe y el buscador de
// reglas, y deja en una carpeta todo lo que hay que poner en la web para tener el Guardián.
//
//   npm run preparar -- --copia webs-de-prueba/mi-web [--nombre "Web de Ana"] [--orden "hugo"] [--rapido]
//
// No toca la web original: trabaja sobre la copia, y lo que hay que instalar queda en
// resultados/<carpeta>/instalar/.
import { execSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { ConfigWeb } from "./cliente-torpe/config.js";
import { leerPanel } from "./cliente-torpe/panel.js";
import { comoSeGenera, errorAlGenerar } from "./como-se-genera.js";
import { conLimites, darConfianza, PIDE_CONFIANZA, quiereMasPermisos } from "./limites.js";
import { DATOS_CORREO } from "./app/puesta-en-marcha.js";
import { inferirPanel } from "./cliente-torpe/inferir-panel.js";
import { ARCHIVO_VERSION, archivosHerramienta, assetsIgnoreConGuardian, versionLocal } from "./app/instalar.js";

function arg(nombre: string, defecto?: string): string | undefined {
  const i = process.argv.indexOf(`--${nombre}`);
  return i > 0 ? process.argv[i + 1] : defecto;
}

// las de dentro («dist/client» de Astro con Cloudflare, la de Vercel…), antes que la carpeta que las contiene
const SALIDAS = ["dist/client", "dist", "_site", ".vercel/output/static", ".output/public", "build/client", "build", "public", "out", "docs", "."];

function ficheros(dir: string): Set<string> {
  const s = new Set<string>();
  if (!existsSync(dir)) return s;
  const ir = (d: string) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (e.name === "node_modules" || e.name === ".git") continue;
      const r = join(d, e.name);
      if (e.isDirectory()) ir(r);
      else s.add(r);
    }
  };
  ir(dir);
  return s;
}

/** Averigua cómo se genera la web, probándolo en una copia aparte. */
function averiguar(copia: string, nombre: string): { cfg: ConfigWeb; notas: string[] } {
  const notas: string[] = [];
  const como = comoSeGenera(copia, arg("orden"));
  const construir = como.construir;
  notas.push(como.nota);
  // sin panel: se crea a partir de los datos de la web (idea 6 de la ronda 4) y se prueba con ese
  if (!existsSync(join(copia, ".pages.yml"))) {
    const texto = inferirPanel(copia);
    if (!/^\s+- name:/m.test(texto)) throw new Error("La web no tiene .pages.yml (el panel de Pages CMS) y tampoco se han encontrado archivos de datos para crearlo (en datos/, data/, content/…).\nQué hacer: pon los textos que editará el cliente en archivos JSON o YAML dentro de «datos/», o escribe el .pages.yml a mano.");
    writeFileSync(join(copia, ".pages.yml"), texto);
    notas.push("La web no tenía panel: se ha creado uno a partir de sus datos (.pages.yml). **Revisa las etiquetas** antes de usarlo.");
  }
  const panel = ".pages.yml";
  const cloudflare = ["wrangler.toml", "wrangler.json", "wrangler.jsonc", ".assetsignore", "_headers"].some((f) => existsSync(join(copia, f)));
  const limiteArchivoMB = cloudflare ? 25 : 100;
  notas.push(cloudflare ? "Parece publicada en Cloudflare: límite de 25 MB por archivo." : "Límite de 100 MB por archivo (GitHub Pages y la mayoría de sitios).");

  // Se genera una vez en una copia para ver dónde deja la web y si borra fotos que no usa.
  const prueba = resolve("resultados/tmp", `${nombre}-preparar`);
  rmSync(prueba, { recursive: true, force: true });
  cpSync(copia, prueba, { recursive: true, verbatimSymlinks: true });
  const medios = leerPanel(prueba, panel).medios.map((m) => m.input);
  const antesMedios = new Map(medios.map((m) => [m, ficheros(join(prueba, m))]));
  const t = Date.now();
  const orden = construir.replaceAll("{python}", spawnSync("python3", ["--version"]).status === 0 ? "python3" : "python");
  try {
    if (orden) execSync(conLimites(orden), { cwd: prueba, stdio: "pipe", timeout: 600_000 });
  } catch (e: any) {
    const dicho = `${e.stdout ?? ""}${e.stderr ?? ""}`;
    if (quiereMasPermisos(dicho)) throw new Error(`El programa que genera la web quiere salir de su carpeta o lanzar otros programas, y no se le ha dejado.\nQué hacer: ${PIDE_CONFIANZA}`);
    throw new Error(errorAlGenerar(orden, dicho));
  }
  const salida = SALIDAS.find((s) => existsSync(join(prueba, s, "index.html")) && (s === "." || statSync(join(prueba, s, "index.html")).mtimeMs >= t)) ?? ".";
  if (construir) notas.push(`Se genera con «${construir}» en ${((Date.now() - t) / 1000).toFixed(0)} s y deja la web en «${salida}».`);
  const restaurar = medios.filter((m) => [...(antesMedios.get(m) ?? [])].some((f) => !existsSync(f)));
  if (restaurar.length) notas.push(`Al generarse borra fotos que no usa de ${restaurar.join(", ")}: se reponen entre pruebas.`);
  const paginas = existsSync(join(prueba, salida))
    ? readdirSync(join(prueba, salida)).filter((f) => f.endsWith(".html") && f !== "404.html").sort((a, b) => (a === "index.html" ? -1 : b === "index.html" ? 1 : a.localeCompare(b))).slice(0, 8)
    : ["index.html"];
  rmSync(prueba, { recursive: true, force: true });
  const cfg: ConfigWeb = { nombre, construir, panel, salida, paginas, limiteArchivoMB };
  if (existsSync(join(copia, ".assetsignore"))) cfg.noSePublica = ".assetsignore";
  if (restaurar.length) cfg.restaurar = restaurar;
  // si falla antes de llegar a «npm run build», es su comprobación propia la que ha frenado el cambio
  if (/&& npm run build$/.test(construir)) cfg.frenado = String.raw`^(?![\s\S]*\n> \S+ build\b)`;
  return { cfg, notas };
}

function correr(titulo: string, args: string[]): boolean {
  console.log(`\n== ${titulo}`);
  // node + tsx directamente (no «npx»): en Windows «npx» es un .cmd y spawnSync no lo encuentra
  const r = spawnSync(process.execPath, [resolve("node_modules/tsx/dist/cli.mjs"), ...args], { stdio: "inherit" });
  return r.status === 0;
}

function main() {
  const copia = resolve(arg("copia")!);
  const carpeta = basename(copia);
  const nombre = arg("nombre", carpeta)!;
  const rapido = process.argv.includes("--rapido");
  const confianza = process.argv.includes("--confianza"); // «Me fío de quien la hizo»: se genera sin límites
  if (confianza) darConfianza();
  console.log(`Preparar · ${nombre}`);
  const { cfg, notas } = averiguar(copia, nombre);
  for (const n of notas) console.log(`- ${n}`);
  mkdirSync("webs", { recursive: true });
  // no se pisa una configuración escrita a mano
  const archivoCfg = existsSync(`webs/${carpeta}.json`) ? `webs/${carpeta}.preparado.json` : `webs/${carpeta}.json`;
  writeFileSync(archivoCfg, JSON.stringify(confianza ? { ...cfg, confianza } : cfg, null, 2) + "\n");

  let conReglas = false;
  if (!rapido) {
    if (!correr("Cliente Torpe", ["src/cliente-torpe/main.ts", "--web", archivoCfg, "--copia", copia])) throw new Error("El Cliente Torpe no ha terminado bien.");
    conReglas = correr("Buscador de reglas", ["src/cliente-torpe/reglas.ts", "--web", archivoCfg, "--copia", copia]);
  }

  const instalar = resolve("resultados", carpeta, "instalar");
  rmSync(instalar, { recursive: true, force: true });
  mkdirSync(join(instalar, ".github/workflows"), { recursive: true });
  writeFileSync(join(instalar, ".guardian.json"), JSON.stringify(cfg, null, 2) + "\n");
  // Plantilla del Guardián, ajustada a esta web
  let flujo = readFileSync("plantillas/guardian.yml", "utf-8");
  const dirFlujos = join(copia, ".github/workflows");
  const publicar = existsSync(dirFlujos)
    ? readdirSync(dirFlujos).find((f) => /\.ya?ml$/.test(f) && /push:[\s\S]*?branches:\s*\[?\s*["']?main/.test(readFileSync(join(dirFlujos, f), "utf-8")))
    : undefined;
  if (publicar) {
    flujo = flujo.replace('FLUJO_PUBLICAR: ""', `FLUJO_PUBLICAR: "${publicar}"`);
    const tieneBoton = /workflow_dispatch/.test(readFileSync(join(dirFlujos, publicar), "utf-8"));
    notas.push(`Se publica con su flujo «${publicar}»: el Guardián lo lanza después de pasar el cambio a main.${tieneBoton ? "" : " **Hay que añadirle «workflow_dispatch»** para que se pueda lanzar."}`);
  }
  if (cfg.construir.includes("{python}")) {
    const py = cfg.construir.split(" ").pop()!;
    const codigo = readdirSync(join(copia, py, "..")).filter((f) => f.endsWith(".py")).map((f) => readFileSync(join(copia, py, "..", f), "utf-8")).join("\n");
    const paquetes = [[/^\s*(from|import)\s+PIL\b/m, "pillow"], [/^\s*(from|import)\s+yaml\b/m, "pyyaml"], [/^\s*(from|import)\s+jinja2\b/m, "jinja2"], [/^\s*(from|import)\s+markdown\b/m, "markdown"]]
      .filter(([re]) => (re as RegExp).test(codigo)).map(([, p]) => p as string);
    if (paquetes.length) {
      flujo = flujo.replace('PIP_PAQUETES: ""', `PIP_PAQUETES: "${paquetes.join(" ")}"`);
      notas.push(`Para generarse necesita estos paquetes de Python: ${paquetes.join(", ")}.`);
    }
  }
  writeFileSync(join(instalar, ".github/workflows/guardian.yml"), flujo);
  // Copia de la herramienta dentro de la web: así no hace falta ningún token
  const herramienta = join(instalar, ".guardian/herramienta");
  mkdirSync(herramienta, { recursive: true });
  for (const [ruta, datos] of archivosHerramienta()) {
    mkdirSync(dirname(join(herramienta, ruta)), { recursive: true });
    writeFileSync(join(herramienta, ruta), datos);
  }
  // la versión de la herramienta: la app avisa cuando la de la web se queda vieja
  writeFileSync(join(instalar, ARCHIVO_VERSION), JSON.stringify(versionLocal(), null, 2) + "\n");
  if (cfg.salida === ".") {
    // lo del Guardián no se debe publicar: si la web tiene «.assetsignore», va ya con las dos líneas
    const ignorar = existsSync(join(copia, ".assetsignore")) ? assetsIgnoreConGuardian(readFileSync(join(copia, ".assetsignore"), "utf-8")) : undefined;
    if (ignorar) writeFileSync(join(instalar, ".assetsignore"), ignorar);
    notas.push(ignorar || existsSync(join(copia, ".assetsignore")) ? "La web se publica desde la raíz del repositorio: «.guardian» y «.guardian.json» van en «.assetsignore» para que no se publiquen." : "La web se publica desde la raíz del repositorio: hay que añadir «.guardian» y «.guardian.json» a lo que no se publica.");
  }
  if (conReglas) cpSync(resolve("resultados", carpeta, "reglas/pages.propuesto.yml"), join(instalar, ".pages.yml"));
  else if (notas.some((n) => n.startsWith("La web no tenía panel"))) cpSync(join(copia, ".pages.yml"), join(instalar, ".pages.yml"));

  const l = [
    `# Instalar el Guardián en ${nombre}`,
    "",
    "## Lo que se ha averiguado",
    "",
    ...notas.map((n) => `- ${n}`),
    "",
    "## Archivos para copiar en la web",
    "",
    "- `.guardian.json`: cómo se genera la web.",
    "- `.github/workflows/guardian.yml`: el Guardián en GitHub Actions.",
    "- `.guardian/herramienta/`: copia de la herramienta (así no hace falta token).",
    conReglas ? "- `.pages.yml`: el panel con las reglas propuestas (ver `../reglas/reglas.md` para el porqué de cada una). Revísalo antes de cambiar el actual." : "- (sin panel propuesto: se ha preparado en modo rápido, sin pruebas)",
    "",
    "## Pasos",
    "",
    "Lo más fácil es seguir la pestaña «Instalar el Guardián» de la app, que se marca sola. A mano:",
    "",
    "1. Copiar estos archivos en la web y subirlos a `main`. La rama `contenido` se crea sola al minuto.",
    "2. En GitHub, Settings › Default branch: poner `contenido`. Pages CMS abre esa rama y el Guardián revisa lo que se guarda en ella.",
    "3. En GitHub, Settings › Secrets and variables › Actions: los datos del correo.",
    ...DATOS_CORREO.map(([n, q]) => `   - \`${n}\`: ${q}.`),
    "4. Hacer un cambio de prueba en Pages CMS y mirar que llega a `main`.",
    "",
  ];
  if (!rapido) l.splice(4 + notas.length, 0, `- Informe del Cliente Torpe: \`../informe.md\`.`);
  writeFileSync(join(instalar, "LEEME.md"), l.join("\n"));
  console.log(`\nListo. Todo en ${instalar}`);
}

try {
  main();
} catch (e: any) {
  console.error(e.message ?? e);
  process.exit(1);
}
