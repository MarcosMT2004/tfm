// Cliente Torpe (versión sencilla de la fase 0).
//
//   npm run torpe -- --web webs/victorcorts.json --copia webs-de-prueba/victorcorts-7f139da [--trabajadores 4] [--solo texto]
//
// 1. Copia la web a una carpeta de trabajo y la genera tal cual: lo que ya falla sin tocar nada no cuenta.
// 2. Lee el panel y prepara los cambios raros, campo por campo.
// 3. Para cada cambio: deja la copia como estaba, aplica el cambio, genera la web y pasa el detector.
// 4. Agrupa lo que sale por «firma» (cada firma es un fallo distinto) y escribe el informe.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright";
import { leerConfig } from "./config.js";
import { camposDelPanel } from "./panel.js";
import { generarMutaciones, Mutacion } from "./mutaciones.js";
import { prepararFotosRaras } from "./imagenes.js";
import { archivosDemasiadoGrandes, construir, firmaDeError, mirarEnNavegador, Problema, recursosRotos, servir, unicos } from "./detector.js";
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

// Los archivos de datos originales, para dejarlo todo como estaba antes de cada cambio
const archivosDatos = [...new Set(camposDelPanel(copia, cfg.panel).map((c) => c.archivo))];
const originales = new Map(archivosDatos.map((a) => [a, readFileSync(join(copia, a), "utf-8")]));

async function revisar(carpeta: string, url: string, browser: any): Promise<{ problemas: Problema[]; ms: number; log: string }> {
  const b = await construir(carpeta, cfg.construir);
  if (!b.ok) return { problemas: [{ tipo: "no-publica", firma: `no-publica: ${firmaDeError(b.salida)}`, detalle: b.salida.trim().split("\n").slice(-1)[0] }], ms: b.ms, log: b.salida };
  const problemas = [...archivosDemasiadoGrandes(carpeta, cfg), ...recursosRotos(carpeta, cfg.paginas), ...(await mirarEnNavegador(browser, url, cfg.paginas))];
  return { problemas: unicos(problemas), ms: b.ms, log: b.salida };
}

function dejarComoEstaba(carpeta: string, base: string) {
  for (const [a, texto] of originales) writeFileSync(join(carpeta, a), texto);
  const sub = join(carpeta, cfg.subidas);
  for (const f of readdirSync(sub)) if (f.startsWith("torpe-")) rmSync(join(sub, f));
  // si el generador borró fotos ya preparadas (porque un cambio las dejó sin uso), se recuperan de la base
  execFileSync("cp", ["-r", "--update=none", join(base, "img") + "/.", join(carpeta, "img")]);
}

async function main() {
  const inicio = Date.now();
  console.log(`Cliente Torpe · ${cfg.nombre} · copia ${nombreCopia}`);
  const fotos = await prepararFotosRaras(resolve("resultados/tmp/fotos-raras"));

  // 1. Punto de partida
  rmSync(tmp, { recursive: true, force: true });
  mkdirSync(tmp, { recursive: true });
  const base = join(tmp, "base");
  cpSync(copia, base, { recursive: true });
  const browser = await chromium.launch();
  const sBase = await servir(base);
  const rBase = await revisar(base, sBase.url, browser);
  sBase.server.close();
  const yaRotas = new Set(rBase.problemas.map((p) => p.firma));
  console.log(`Sin tocar nada: ${rBase.problemas.length} avisos que ya estaban (no cuentan). Generar la web tarda ${(rBase.ms / 1000).toFixed(1)} s.`);
  if (rBase.problemas.some((p) => p.tipo === "no-carga")) {
    console.log("El detector no consigue abrir las páginas sin tocar nada; se para para no dar resultados falsos:", rBase.problemas[0].detalle);
    await browser.close();
    process.exit(3);
  }
  if (rBase.problemas.some((p) => p.tipo === "no-publica")) {
    console.log("La web ya no se publica sin tocar nada:", rBase.problemas[0].firma);
    writeFileSync(join(tmp, "base.log"), rBase.log);
    await browser.close();
    process.exit(2);
  }

  // 2. Cambios raros
  const campos = camposDelPanel(copia, cfg.panel);
  let mutaciones = generarMutaciones(campos);
  if (solo) mutaciones = mutaciones.filter((m) => m.id.includes(solo));
  console.log(`${campos.length} campos del panel, ${mutaciones.length} cambios raros. ${trabajadores} a la vez.`);

  // 3. Probarlos en varias copias a la vez
  const resultados: Resultado[] = [];
  let siguiente = 0;
  const trabajar = async (n: number) => {
    const carpeta = join(tmp, `trabajo-${n}`);
    cpSync(base, carpeta, { recursive: true });
    const s = await servir(carpeta);
    while (siguiente < mutaciones.length) {
      const m: Mutacion = mutaciones[siguiente++];
      dejarComoEstaba(carpeta, base);
      m.aplicar(carpeta, fotos, cfg.subidas);
      const r = await revisar(carpeta, s.url, browser);
      const nuevos = r.problemas.filter((p) => !yaRotas.has(p.firma));
      resultados.push({ id: m.id, campo: m.campo, tipoCampo: m.tipoCampo, cambio: m.cambio, explicacion: m.explicacion, realista: m.realista, problemas: nuevos, msGenerar: r.ms });
      if (resultados.length % 25 === 0) console.log(`  ${resultados.length}/${mutaciones.length} · ${resultados.filter((x) => x.problemas.length).length} rompen algo`);
    }
    s.server.close();
  };
  await Promise.all(Array.from({ length: trabajadores }, (_, i) => trabajar(i)));
  await browser.close();

  // 4. Informe
  mkdirSync(salida, { recursive: true });
  const minutos = (Date.now() - inicio) / 60000;
  escribirInforme(salida, { web: cfg.nombre, copia: nombreCopia, campos: campos.length, minutos, yaRotas: rBase.problemas, resultados });
  console.log(`Hecho en ${minutos.toFixed(1)} min. Informe en ${join(salida, "informe.md")}`);
  if (!existsSync(join(salida, "informe.md"))) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
