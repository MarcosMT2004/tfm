// Cliente Torpe.
//
//   npm run torpe -- --web webs/victorcorts.json --copia webs-de-prueba/victorcorts-7f139da [--trabajadores 4] [--solo texto] [--panel otro.pages.yml] [--nombre carpeta] [--aprendido]
//
// 1. Copia la web y la genera tal cual: lo que ya falla sin tocar nada no cuenta (banco.ts).
// 2. Lee el panel y prepara los cambios raros, campo por campo (mutaciones.ts).
// 3. Prueba cada cambio en varias copias a la vez y pasa el detector (detector.ts).
// 4. Agrupa lo que sale y escribe el informe (informe.ts).
// Con --panel se prueba la web con otro .pages.yml (por ejemplo, el que propone reglas.ts).
import { mkdirSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { leerConfig } from "./config.js";
import { generarMutaciones } from "./mutaciones.js";
import { prepararFotosRaras } from "./imagenes.js";
import { escribirInforme, Resultado } from "./informe.js";
import { Banco } from "./banco.js";
import { leerAprendido, mutacionesAprendidas } from "./aprendido.js";

function arg(nombre: string, defecto?: string): string | undefined {
  const i = process.argv.indexOf(`--${nombre}`);
  return i > 0 ? process.argv[i + 1] : defecto;
}

async function main() {
  const cfg = leerConfig(arg("web")!);
  const copia = resolve(arg("copia")!);
  const trabajadores = Number(arg("trabajadores", "4"));
  const solo = arg("solo");
  const panelOtro = arg("panel");
  const nombre = arg("nombre", basename(copia))!;
  const inicio = Date.now();
  console.log(`Cliente Torpe · ${cfg.nombre} · ${nombre}`);
  const fotos = await prepararFotosRaras(resolve("resultados/tmp/fotos-raras"));

  const banco = new Banco(cfg, copia, resolve("resultados/tmp", nombre), panelOtro ? resolve(panelOtro) : cfg.panel);
  await banco.preparar();
  const pb = banco.problemasBase;
  console.log(`Sin tocar nada: ${pb.length} avisos que ya estaban (no cuentan). ${banco.paginasBase} páginas. Generar la web tarda ${(banco.msBase / 1000).toFixed(1)} s.`);
  if (pb.some((p) => p.tipo === "no-carga")) {
    console.log("El detector no consigue abrir las páginas sin tocar nada; se para para no dar resultados falsos:", pb.find((p) => p.tipo === "no-carga")!.detalle);
    await banco.cerrar();
    process.exit(3);
  }
  if (pb.some((p) => p.tipo === "no-publica" || p.tipo === "frenado")) {
    // ¿o es que se rompe solo con guardar? Se genera otra vez con sus archivos tal como están, sin reescribirlos
    const talCual = new Banco(cfg, copia, resolve("resultados/tmp", `${nombre}-tal-cual`));
    talCual.talCual = true;
    await talCual.preparar();
    await talCual.cerrar();
    if (!talCual.problemasBase.length) console.log("OJO: esta web se rompe solo con guardar en el panel, aunque no se cambie nada. Antes de dárselo al cliente hay que arreglar cómo están escritos sus archivos (por ejemplo, fechas entre comillas).");
    console.log("La web ya no se publica sin tocar nada:", pb[0].firma);
    writeFileSync(join(banco.tmp, "base.log"), banco.logBase);
    await banco.cerrar();
    process.exit(2);
  }

  let mutaciones = generarMutaciones(banco.panel.campos);
  // --aprendido: también los valores reales que frenó el Guardián en cualquier web (aprendido.ts)
  if (process.argv.includes("--aprendido")) {
    const extra = mutacionesAprendidas(banco.panel.campos, leerAprendido());
    console.log(`Casos aprendidos del Guardián: ${extra.length} cambios más.`);
    mutaciones = [...mutaciones, ...extra];
  }
  if (solo) mutaciones = mutaciones.filter((m) => solo.split("|").some((t) => m.id.includes(t))); // varios, separados por «|»
  console.log(`${banco.panel.campos.length} campos del panel en ${banco.panel.archivos.length} archivos, ${mutaciones.length} cambios raros. ${trabajadores} a la vez.`);
  await banco.abrirTrabajos(trabajadores);

  const resultados: Resultado[] = [];
  await Promise.all(
    mutaciones.map(async (m) => {
      const r = await banco.probar((carpeta) => m.aplicar(carpeta, fotos));
      resultados.push({ id: m.id, campo: m.campo, tipoCampo: m.tipoCampo, cambio: m.cambio, explicacion: m.explicacion, realista: m.realista, problemas: r.problemas, msGenerar: r.ms, paginas: r.paginas });
      if (resultados.length % 25 === 0) console.log(`  ${resultados.length}/${mutaciones.length} · ${resultados.filter((x) => x.problemas.length).length} rompen algo`);
    }),
  );
  await banco.cerrar();

  const salida = resolve("resultados", nombre);
  mkdirSync(salida, { recursive: true });
  const minutos = (Date.now() - inicio) / 60000;
  escribirInforme(salida, { web: cfg.nombre, copia: nombre, campos: banco.panel.campos.length, minutos, yaRotas: pb, resultados });
  console.log(`Hecho en ${minutos.toFixed(1)} min. Informe en ${join(salida, "informe.md")}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
