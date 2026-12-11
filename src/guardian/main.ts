// Guardián: revisa un cambio del cliente ANTES de publicarlo y le dice, en palabras normales, si se
// puede publicar y qué arreglar.
//
//   npm run guardian -- --web webs/ajat-mairie.json --antes <versión publicada> --despues <versión nueva> [--informe aviso.md] [--json resultado.json]
//
// 1. Mira qué ha cambiado, campo a campo, con los nombres del panel (cambios.ts).
// 2. Comprobaciones rápidas de lo que el panel no puede impedir: fotos que no existen o no son fotos,
//    fotos borradas que se siguen usando, decimales donde la web quiere enteros (comprobaciones.ts), y
//    qué regla del comprobador propio de la web no se cumple, si lo tiene y frena (comprobador.ts).
// 3. Genera la web con el cambio y pasa el mismo detector que el Cliente Torpe; solo cuenta lo que
//    no fallaba ya en la versión publicada (banco.ts).
// 4. Escribe el aviso (mensaje.ts). Sale con código 1 si el cambio no se debe publicar.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { leerConfig } from "../cliente-torpe/config.js";
import { Banco } from "../cliente-torpe/banco.js";
import { corto, diferencias } from "./cambios.js";
import { Resultado } from "./resultado.js";
import { comprobacionesRapidas, datosOcultosBorrados } from "./comprobaciones.js";
import { avisosDeFotos } from "./fotos.js";
import { avisosDePersonales } from "./personales.js";
import { anadirRedirecciones, avisosDeRedirecciones, emparejar, Par } from "./redirecciones.js";
import { paginasHtml } from "../cliente-torpe/metamorficas.js";
import { avisosDelContenido, sinRarosRepetidos } from "../cliente-torpe/contenido.js";
import { avisosDelComprobador } from "./comprobador.js";
import { avisosDelDetector, escribirMensaje } from "./mensaje.js";

function arg(nombre: string, defecto?: string): string | undefined {
  const i = process.argv.indexOf(`--${nombre}`);
  return i > 0 ? process.argv[i + 1] : defecto;
}

async function main() {
  const cfg = leerConfig(arg("web")!);
  cfg.maxPaginas = Math.max(cfg.maxPaginas ?? 6, 20); // aquí hay una sola prueba: se pueden mirar más páginas
  const antes = resolve(arg("antes")!);
  const despues = resolve(arg("despues")!);
  const informe = arg("informe");
  const json = arg("json"); // resultado para la app (Historial): qué cambió, si se publica y por qué
  const guardarJson = (r: Resultado) => json && writeFileSync(json, JSON.stringify(r, null, 2));
  const inicio = Date.now();

  const dif = diferencias(antes, despues, cfg.panel);
  console.log(`Guardián · ${cfg.nombre} · ${dif.cambios.length} campos cambiados, ${dif.fotosNuevas.length} fotos nuevas, ${dif.fotosBorradas.length} borradas`);
  if (!dif.cambios.length && !dif.fotosNuevas.length && !dif.fotosBorradas.length && !dif.entradasNuevas.length && !dif.entradasBorradas.length) {
    const texto = `# ✅ No hay cambios de contenido en ${cfg.nombre}\n`;
    if (informe) writeFileSync(informe, texto);
    guardarJson({ version: 1, web: cfg.nombre, fecha: new Date().toISOString(), veredicto: "sin-cambios", cambios: [], nuevas: [], borradas: [], fotosNuevas: [], fotosBorradas: [], avisos: [], segundos: 0 });
    console.log(texto);
    return;
  }
  const avisos = comprobacionesRapidas(dif, despues, undefined, cfg.panel);
  // si la web trae un comprobador propio y frena el cambio, se explica qué regla suya no se cumple
  avisos.push(...avisosDelComprobador(antes, despues, cfg.construir, dif));
  // datos que el panel no muestra y que Pages CMS ha borrado al guardar (aviso para Marcos, no frena)
  avisos.push(...datosOcultosBorrados(antes, despues, dif, cfg.panel));
  // fotos subidas: ubicación GPS, HEIC del iPhone, fotos de lado y enormes
  avisos.push(...avisosDeFotos(dif.fotosNuevas, despues));
  // datos personales nuevos en los textos (DNI, cuenta, teléfono, correo que no estaban ya en la web)
  const publicado = dif.archivos.map((f) => (existsSync(join(antes, f.archivo)) ? readFileSync(join(antes, f.archivo), "utf-8") : "")).join("\n");
  avisos.push(...avisosDePersonales(dif.cambios, publicado));
  // valores muy distintos de los que ya hay en el mismo campo (aprendido del contenido publicado)
  avisos.push(...avisosDelContenido(antes, despues, dif, cfg.panel));

  // La versión publicada se genera tal cual: lo que ya fallaba ahí no es culpa de este cambio.
  const banco = new Banco(cfg, antes, resolve("resultados/tmp/guardian"));
  await banco.preparar();
  const baseRota = banco.problemasBase.some((p) => ["no-publica", "frenado", "no-carga"].includes(p.tipo));
  avisos.push(...comprobacionesRapidas({ ...dif, cambios: dif.cambios, fotosBorradas: [] }, despues, banco.base).filter((a) => /entero/.test(a.que)));
  await banco.abrirTrabajos(1);
  let pares: Par[] = [];
  const r = await banco.probar((carpeta) => {
    // se pone el contenido nuevo: archivos de datos y fotos, tal como los dejó el panel
    for (const f of dif.archivos) {
      mkdirSync(dirname(join(carpeta, f.archivo)), { recursive: true });
      cpSync(join(despues, f.archivo), join(carpeta, f.archivo));
    }
    for (const e of dif.entradasBorradas) rmSync(join(carpeta, e), { force: true });
    for (const m of dif.medios) if (existsSync(join(despues, m.input))) cpSync(join(despues, m.input), join(carpeta, m.input), { recursive: true });
    for (const f of dif.fotosBorradas) rmSync(join(carpeta, f), { force: true });
  }, baseRota, (carpeta) => {
    // páginas que cambian de dirección o desaparecen (enlaces ya compartidos que darían error)
    if (dif.entradasNuevas.length || dif.entradasBorradas.length || dif.cambios.length) pares = emparejar(paginasHtml(join(banco.base, cfg.salida)), paginasHtml(join(carpeta, cfg.salida)));
  });
  await banco.cerrar();
  // Si la versión publicada ya no se generaba, no hay con qué comparar: cuenta todo lo de la nueva.
  const problemas = r.problemas;
  avisos.push(...avisosDelDetector(problemas, r.log, dif.cambios));
  // si la web tiene archivo de redirecciones, se añaden en la versión nueva (el flujo de GitHub lo sube)
  if (cfg.redirecciones) anadirRedirecciones(despues, cfg.redirecciones, pares);
  avisos.push(...avisosDeRedirecciones(pares, !!cfg.redirecciones));

  const m = escribirMensaje({ nombreWeb: cfg.nombre, cambios: dif.cambios, entradasNuevas: dif.entradasNuevas, entradasBorradas: dif.entradasBorradas, fotosNuevas: dif.fotosNuevas, fotosBorradas: dif.fotosBorradas, avisos: sinRarosRepetidos(avisos), problemas, log: r.log });
  if (informe) writeFileSync(informe, m.texto);
  guardarJson({
    version: 1,
    web: cfg.nombre,
    fecha: new Date().toISOString(),
    veredicto: m.bloquea ? "frenado" : m.avisos.length ? "publicado-con-avisos" : "publicado",
    cambios: dif.cambios.map((c) => ({ campo: c.etiqueta, antes: corto(c.antes), despues: corto(c.despues) })),
    nuevas: dif.entradasNuevas,
    borradas: dif.entradasBorradas,
    fotosNuevas: dif.fotosNuevas,
    fotosBorradas: dif.fotosBorradas,
    avisos: m.avisos.map((a) => ({ grave: a.grave, donde: a.donde, que: a.que, hacer: a.hacer })),
    segundos: Math.round((Date.now() - inicio) / 1000),
    casos: m.bloquea
      ? dif.cambios
          .filter((c) => c.def && !c.def.list && c.def.type !== "object" && JSON.stringify(c.despues ?? null).length <= 2000)
          .map((c) => ({ archivo: c.archivo, ruta: c.ruta, tipo: c.def!.type, valor: c.despues ?? null, motivo: m.avisos.find((a) => a.grave && a.donde === c.etiqueta)?.que ?? m.avisos.find((a) => a.grave)?.que ?? "" }))
      : undefined,
  });
  console.log(m.texto);
  console.log(`(${((Date.now() - inicio) / 1000).toFixed(0)} s)`);
  process.exitCode = m.bloquea ? 1 : 0;
}

main().catch((e) => {
  console.error(e);
  process.exit(2);
});
