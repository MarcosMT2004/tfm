// Cliente Torpe (versión sencilla de la fase 0).
//
//   npm run torpe -- --web webs/victorcorts.json --copia webs-de-prueba/victorcorts-7f139da [--trabajadores 4] [--solo texto]
//
// 1. Copia la web a una carpeta de trabajo y la genera tal cual: lo que ya falla sin tocar nada no cuenta.
// 2. Lee el panel y prepara los cambios raros, campo por campo.
// 3. Para cada cambio: deja la copia como estaba, aplica el cambio, genera la web y pasa el detector
//    (solo se abren en el navegador las páginas que han cambiado).
// 4. Agrupa lo que sale por «firma» (cada firma es un fallo distinto) y escribe el informe.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { chromium, Browser } from "playwright";
import { leerConfig } from "./config.js";
import { leerPanel } from "./panel.js";
import { generarMutaciones, Mutacion } from "./mutaciones.js";
import { prepararFotosRaras } from "./imagenes.js";
import { escribirDatos, leerDatos } from "./datos.js";
import { archivosDemasiadoGrandes, construir, firmaDeError, huellas, mirarEnNavegador, Problema, recursosRotos, servir, unicos } from "./detector.js";
import { escribirInforme, Resultado } from "./informe.js";

function arg(nombre: string, defecto?: string): string | undefined {
  const i = process.argv.indexOf(`--${nombre}`);
  return i > 0 ? process.argv[i + 1] : defecto;
}

const cfg = leerConfig(arg("web")!);
const copia = resolve(arg("copia")!);
const trabajadores = Number(arg("trabajadores", "4"));
const solo = arg("solo");
const nombreCopia = basename(copia);
const tmp = resolve("resultados/tmp", nombreCopia);
const salida = resolve("resultados", nombreCopia);

let originales = new Map<string, string>(); // archivo de datos → su texto original
let huellaBase = new Map<string, string>(); // página → huella, sin tocar nada

/** Páginas que han cambiado respecto a la web sin tocar (las de «paginas» primero). */
function paginasCambiadas(carpeta: string): string[] {
  const ahora = huellas(join(carpeta, cfg.salida));
  const cambiadas = [...ahora].filter(([p, h]) => huellaBase.get(p) !== h).map(([p]) => p);
  const prioridad = (p: string) => (cfg.paginas?.includes(p) ? 0 : 1);
  return cambiadas.sort((a, b) => prioridad(a) - prioridad(b) || a.localeCompare(b)).slice(0, cfg.maxPaginas ?? 6);
}

async function revisar(carpeta: string, url: string, browser: Browser, paginas?: string[]): Promise<{ problemas: Problema[]; ms: number; log: string; paginas: string[] }> {
  const b = await construir(carpeta, cfg.construir);
  // Algunas webs comprueban los datos al generarse (Astro: «InvalidContentEntryDataError») y paran a
  // propósito. La web tampoco se actualiza, pero no es un error de programación: se cuenta como «frenado».
  const frenado = /InvalidContentEntryDataError|does not match collection schema|ZodError/.test(b.salida) || (!!cfg.frenado && new RegExp(cfg.frenado).test(b.salida));
  if (!b.ok) return { problemas: [{ tipo: frenado ? "frenado" : "no-publica", firma: `${frenado ? "frenado" : "no-publica"}: ${firmaDeError(b.salida)}`, detalle: b.salida.trim().split("\n").slice(-3).join(" ").slice(0, 300) }], ms: b.ms, log: b.salida, paginas: [] };
  const pags = paginas ?? paginasCambiadas(carpeta);
  const dirSalida = join(carpeta, cfg.salida);
  const problemas = [...archivosDemasiadoGrandes(carpeta, cfg), ...recursosRotos(dirSalida, pags), ...(await mirarEnNavegador(browser, url, pags))];
  return { problemas: unicos(problemas), ms: b.ms, log: b.salida, paginas: pags };
}

function dejarComoEstaba(carpeta: string, base: string, medios: string[]) {
  for (const [a, texto] of originales) writeFileSync(join(carpeta, a), texto);
  for (const m of medios) {
    const dir = join(carpeta, m);
    if (existsSync(dir)) for (const f of readdirSync(dir)) if (f.startsWith("torpe-")) rmSync(join(dir, f));
  }
  // la carpeta de la web generada vuelve a ser la de la base: algunos generadores (Eleventy) no la vacían y
  // dejarían ahí las fotos raras de la prueba anterior
  if (cfg.salida !== ".") {
    rmSync(join(carpeta, cfg.salida), { recursive: true, force: true });
    cpSync(join(base, cfg.salida), join(carpeta, cfg.salida), { recursive: true });
  }
  // lo que el generador haya borrado (fotos preparadas que un cambio dejó sin uso) se recupera de la base
  for (const r of cfg.restaurar ?? []) cpSync(join(base, r), join(carpeta, r), { recursive: true, force: false, errorOnExist: false });
}

async function main() {
  const inicio = Date.now();
  console.log(`Cliente Torpe · ${cfg.nombre} · copia ${nombreCopia}`);
  const fotos = await prepararFotosRaras(resolve("resultados/tmp/fotos-raras"));

  // 1. Punto de partida. Los archivos de datos se reescriben una vez con nuestro lector, para que el
  //    formato (comillas, sangrías) sea el mismo en la base y en las pruebas y no cuente como cambio.
  rmSync(tmp, { recursive: true, force: true });
  mkdirSync(tmp, { recursive: true });
  const base = join(tmp, "base");
  cpSync(copia, base, { recursive: true, verbatimSymlinks: true });
  const panel = leerPanel(base, cfg.panel);
  for (const { archivo, formato } of panel.archivos) {
    escribirDatos(join(base, archivo), formato, leerDatos(join(base, archivo), formato));
    originales.set(archivo, readFileSync(join(base, archivo), "utf-8"));
  }
  const browser = await chromium.launch();
  const rBase = await revisar(base, "", browser, []);
  huellaBase = huellas(join(base, cfg.salida));
  const sBase = await servir(join(base, cfg.salida));
  const todas = [...huellaBase.keys()];
  const paginasBase = [...(cfg.paginas ?? []), ...todas.filter((p) => !cfg.paginas?.includes(p))].slice(0, 40);
  const problemasBase = rBase.problemas.length ? rBase.problemas : unicos([...recursosRotos(join(base, cfg.salida), paginasBase), ...(await mirarEnNavegador(browser, sBase.url, paginasBase))]);
  sBase.server.close();
  const yaRotas = new Set(problemasBase.map((p) => p.firma));
  console.log(`Sin tocar nada: ${problemasBase.length} avisos que ya estaban (no cuentan). ${huellaBase.size} páginas. Generar la web tarda ${(rBase.ms / 1000).toFixed(1)} s.`);
  if (problemasBase.some((p) => p.tipo === "no-carga")) {
    console.log("El detector no consigue abrir las páginas sin tocar nada; se para para no dar resultados falsos:", problemasBase.find((p) => p.tipo === "no-carga")!.detalle);
    await browser.close();
    process.exit(3);
  }
  if (problemasBase.some((p) => p.tipo === "no-publica")) {
    console.log("La web ya no se publica sin tocar nada:", problemasBase[0].firma);
    writeFileSync(join(tmp, "base.log"), rBase.log);
    await browser.close();
    process.exit(2);
  }

  // 2. Cambios raros
  let mutaciones = generarMutaciones(panel.campos);
  if (solo) mutaciones = mutaciones.filter((m) => m.id.includes(solo));
  console.log(`${panel.campos.length} campos del panel en ${panel.archivos.length} archivos, ${mutaciones.length} cambios raros. ${trabajadores} a la vez.`);

  // 3. Probarlos en varias copias a la vez
  const resultados: Resultado[] = [];
  const medios = panel.medios.map((m) => m.input);
  let siguiente = 0;
  const trabajar = async (n: number) => {
    const carpeta = join(tmp, `trabajo-${n}`);
    cpSync(base, carpeta, { recursive: true, verbatimSymlinks: true });
    const s = await servir(join(carpeta, cfg.salida));
    while (siguiente < mutaciones.length) {
      const m: Mutacion = mutaciones[siguiente++];
      dejarComoEstaba(carpeta, base, medios);
      m.aplicar(carpeta, fotos);
      const r = await revisar(carpeta, s.url, browser);
      const nuevos = r.problemas.filter((p) => !yaRotas.has(p.firma));
      resultados.push({ id: m.id, campo: m.campo, tipoCampo: m.tipoCampo, cambio: m.cambio, explicacion: m.explicacion, realista: m.realista, problemas: nuevos, msGenerar: r.ms, paginas: r.paginas });
      if (resultados.length % 25 === 0) console.log(`  ${resultados.length}/${mutaciones.length} · ${resultados.filter((x) => x.problemas.length).length} rompen algo`);
    }
    s.server.close();
  };
  await Promise.all(Array.from({ length: trabajadores }, (_, i) => trabajar(i)));
  await browser.close();

  // 4. Informe
  mkdirSync(salida, { recursive: true });
  const minutos = (Date.now() - inicio) / 60000;
  escribirInforme(salida, { web: cfg.nombre, copia: nombreCopia, campos: panel.campos.length, minutos, yaRotas: problemasBase, resultados });
  console.log(`Hecho en ${minutos.toFixed(1)} min. Informe en ${join(salida, "informe.md")}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
