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
import { corto, diferencias, textosDelPanel, type Diferencias } from "./cambios.js";
import { Resultado } from "./resultado.js";
import { comprobacionesRapidas, datosOcultosBorrados } from "./comprobaciones.js";
import { avisosDeFotos, avisosDeForma, fotosConUbicacion, leerFoto } from "./fotos.js";
import { avisosDePersonales } from "./personales.js";
import { anadirRedirecciones, avisosDeRedirecciones, emparejar, Par, sinLasQueBorro, urlDePagina } from "./redirecciones.js";
import { paginasHtml } from "../cliente-torpe/metamorficas.js";
import { avisosDelContenido, sinRarosRepetidos } from "../cliente-torpe/contenido.js";
import { avisosDelComprobador } from "./comprobador.js";
import { avisosDeVisibilidad } from "./visible.js";
import { avisosDePeligro, avisosDeSubidas } from "./codigo-peligroso.js";
import { textoPintado } from "./texto-pintado.js";
import { avisosDelAvisoWeb } from "./aviso-web.js";
import { avisosDeDatosRepetidos } from "./datos-repetidos.js";
import { avisosDeOrtografia } from "./ortografia.js";
import { avisosDeImposibles } from "./imposibles.js";
import { avisosDeCosasRaras } from "./raros.js";
import { conNombre } from "./quien.js";
import { avisosDeInvisibles } from "./invisibles.js";
import { avisosDeBorrados } from "./borrados.js";
import { avisosDeCodigoALaVista, avisosDeComido } from "./comido.js";
import { avisosDeMalEscrito } from "./mal-escrito.js";
import { huellas } from "../cliente-torpe/detector.js";
import { avisosDeDespistes, avisosDeEnlacesPerdidos, avisosDeEntradas, avisosDeMarcasALaVista, enlazaA, rutasDeLaWeb, type EntradaMirada } from "./despistes.js";
import { sinRecorteDeAntes } from "./recorte-heredado.js";
import { avisosDeIdiomas, gemelosDelPanel } from "./idiomas.js";
import { capturasAntesDespues, elegirPagina } from "./capturas.js";
import { compararCapturas } from "./comparar.js";
import { avisosDeRendimiento, medirPagina } from "./rendimiento.js";
import { avisosDeTerceros, htmlDeLaWeb } from "./terceros.js";
import { leerDatos } from "../cliente-torpe/datos.js";
import { cambiosSinPublicar, htmlDelCorreo, textoDelCorreo } from "./correo.js";
import { avisosDelDetector, escribirMensaje } from "./mensaje.js";
import { dibujarPanel } from "./foto-panel.js";
import { type Arreglo, buscarCorte, fotoAArreglar, frasesDelArreglo, huellaGit, rehacerFoto, textoRecortado } from "./arreglos.js";
import { cambiarDatos } from "../cliente-torpe/mutaciones.js";
import { frasesPerdidas } from "../vigilar/frases.js";
import { cambiosDelicados } from "./delicados.js";
import { avisosDeAccesibilidad, revisarAccesibilidad } from "./accesibilidad.js";

function arg(nombre: string, defecto?: string): string | undefined {
  const i = process.argv.indexOf(`--${nombre}`);
  return i > 0 ? process.argv[i + 1] : defecto;
}

/** Cada archivo del panel que ha cambiado, con lo que tenía antes y, si es nuevo, con las demás entradas de su colección. */
function entradasMiradas(dif: Diferencias, antes: string, despues: string): EntradaMirada[] {
  const tocados = new Set(dif.cambios.map((c) => c.archivo));
  const nombre = (f: string) => f.split("/").pop()!.replace(/\.\w+$/, "");
  const renombrada = (f: string) => dif.renombradas.find((r) => r.a === f)?.de;
  return dif.archivos.filter((f) => tocados.has(f.archivo)).map((f) => {
    const viejo = renombrada(f.archivo) ?? f.archivo;
    const deSuColeccion = dif.archivos.filter((h) => h !== f && h.campos === f.campos && dirname(h.archivo) === dirname(f.archivo));
    const hermanas = deSuColeccion.filter((h) => existsSync(join(antes, h.archivo)));
    const nuevas = deSuColeccion.filter((h) => !hermanas.includes(h) && existsSync(join(despues, h.archivo)) && dif.archivos.indexOf(h) < dif.archivos.indexOf(f));
    return {
      etiqueta: f.etiqueta,
      campos: f.campos,
      datos: leerDatos(join(despues, f.archivo), f.formato),
      antes: existsSync(join(antes, viejo)) ? leerDatos(join(antes, viejo), f.formato) : undefined,
      hermanas: hermanas.map((h) => ({ nombre: nombre(h.archivo), datos: leerDatos(join(antes, h.archivo), h.formato) })),
      nuevas: nuevas.map((h) => ({ nombre: nombre(h.archivo), datos: leerDatos(join(despues, h.archivo), h.formato) })),
    };
  });
}

async function main() {
  const cfg = leerConfig(arg("web")!);
  cfg.maxPaginas = Math.max(cfg.maxPaginas ?? 6, 20); // aquí hay una sola prueba: se pueden mirar más páginas
  const antes = resolve(arg("antes")!);
  const despues = resolve(arg("despues")!);
  const informe = arg("informe");
  const dirArreglo = arg("arreglo") ? resolve(arg("arreglo")!) : undefined; // carpeta donde dejar el arreglo con un clic (archivos y arreglo.json)
  const capturas = arg("capturas"); // carpeta donde dejar antes.png y despues.png (móvil) para el aviso
  const json = arg("json"); // resultado para la app (Historial): qué cambió, si se publica y por qué
  const guardarJson = (r: Resultado) => json && writeFileSync(json, JSON.stringify(r, null, 2));
  const inicio = Date.now();

  const dif = diferencias(antes, despues, cfg.panel);
  console.log(`Guardián · ${cfg.nombre} · ${dif.cambios.length} campos cambiados, ${dif.fotosNuevas.length} fotos nuevas, ${dif.fotosBorradas.length} borradas`);
  // una página o un programa subidos a la biblioteca de fotos (también si sustituyen a un archivo que ya estaba)
  const subidas = avisosDeSubidas(antes, despues, dif.medios.map((m) => m.input));
  if (!subidas.length && !dif.cambios.length && !dif.fotosNuevas.length && !dif.fotosBorradas.length && !dif.entradasNuevas.length && !dif.entradasBorradas.length) {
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
  avisos.push(...datosOcultosBorrados(antes, despues, dif));
  // fotos subidas: ubicación GPS, HEIC del iPhone, fotos de lado y enormes
  avisos.push(...avisosDeFotos(dif.fotosNuevas, despues));
  // una foto con otra forma que la que sustituye: se recortará o se deformará (ronda 3, idea 5)
  avisos.push(...avisosDeForma(dif.cambios, antes, despues));
  // datos personales nuevos en los textos (DNI, cuenta, teléfono, correo que no estaban ya en la web)
  const publicado = dif.archivos.map((f) => (existsSync(join(antes, f.archivo)) ? readFileSync(join(antes, f.archivo), "utf-8") : "")).join("\n");
  avisos.push(...avisosDePersonales(dif.cambios, publicado));
  // despistes que no rompen nada: relleno, notas sin quitar, el saludo de la IA, texto cortado o pegado dos veces
  const despistes = avisosDeDespistes(dif.cambios, publicado);
  avisos.push(...despistes);
  // faltas de ortografía en las palabras nuevas (ronda 7, idea 2): leve, con la palabra corregida
  const sinDespistes = dif.cambios.filter((c) => !despistes.some((d) => d.donde === c.etiqueta)); // un «Lorem ipsum» no tiene faltas: sobra entero
  const faltas = avisosDeOrtografia(sinDespistes, publicado);
  // … y lo que no se parece al resto de la web: palabras casi iguales, signos de programa, enlaces a medio escribir
  avisos.push(...faltas, ...avisosDeCosasRaras(sinDespistes.filter((c) => !faltas.some((f) => f.donde === c.etiqueta)), publicado));
  // … y lo que no puede ser: un 31 de noviembre, un día que no cuadra, un paréntesis sin cerrar
  avisos.push(...avisosDeImposibles(sinDespistes, publicado));
  // el aviso con fechas (ronda 8): días al revés, ya pasados o sin fin
  avisos.push(...avisosDelAvisoWeb([...new Set(dif.cambios.map((c) => c.archivo))].filter((a) => a.endsWith("aviso.json")).map((archivo) => ({ archivo, datos: leerDatos(join(despues, archivo), "json") })), new Date()));
  avisos.push(...subidas);
  // caracteres invisibles pegados de Word o WhatsApp (el texto no se parte, o el campo sale vacío)
  avisos.push(...avisosDeInvisibles(dif.cambios));
  // textos que pierden más de la mitad, o vídeos, fotos y enlaces que desaparecen (¿borrado sin querer?)
  avisos.push(...avisosDeBorrados(dif.cambios));
  // correos, enlaces, teléfonos y precios mal escritos (ronda 12)
  avisos.push(...avisosDeMalEscrito(dif.cambios));
  // entradas repetidas o con algo en blanco, y listas vaciadas
  avisos.push(...avisosDeEntradas(entradasMiradas(dif, antes, despues)));
  // un dato (hora, precio, teléfono) cambiado en un idioma que sigue viejo en las otras versiones
  const formatoDe = new Map(dif.archivos.map((a) => [a.archivo, a.formato]));
  // (también si cada idioma es un archivo distinto del panel con los mismos campos: gemelosDelPanel)
  avisos.push(...avisosDeIdiomas(dif.cambios, [...formatoDe.keys()], (f) => leerDatos(join(despues, f), formatoDe.get(f)!), gemelosDelPanel(dif.archivos)));
  // valores muy distintos de los que ya hay en el mismo campo (aprendido del contenido publicado)
  avisos.push(...avisosDelContenido(antes, despues, dif, cfg.panel));

  // La versión publicada se genera tal cual: lo que ya fallaba ahí no es culpa de este cambio.
  const banco = new Banco(cfg, antes, resolve("resultados/tmp/guardian"));
  banco.talCual = true;
  await banco.preparar();
  const baseRota = banco.problemasBase.some((p) => ["no-publica", "frenado", "no-carga"].includes(p.tipo));
  avisos.push(...comprobacionesRapidas({ ...dif, cambios: dif.cambios, fotosBorradas: [] }, despues, banco.base).filter((a) => /entero/.test(a.que)));
  await banco.abrirTrabajos(1);
  let pares: Par[] = [];
  let textoDespues = ""; // texto visible de la web con el cambio (para «¿se ve el cambio?»)
  let htmlDespues = new Map<string, string>(); // página → HTML de la web con el cambio
  let huellasDespues = new Map<string, string>(); // página → huella de su HTML, para saber cuáles cambian
  let rutasDespues = new Set<string>(); // direcciones que existen en la web con el cambio («carta», «img/foto.jpg»)
  let gpsDespues = -1; // fotos de la web generada que llevan la ubicación (-1: no se ha podido mirar)
  const copiaDespues = resolve("resultados/tmp/guardian-capturas-web"); // HTML de la web con el cambio (para los terceros que entran)
  // se pone el contenido nuevo: archivos de datos y fotos, tal como los dejó el panel
  const ponerCambio = (carpeta: string) => {
    for (const f of dif.archivos) {
      mkdirSync(dirname(join(carpeta, f.archivo)), { recursive: true });
      cpSync(join(despues, f.archivo), join(carpeta, f.archivo));
    }
    for (const e of dif.entradasBorradas) rmSync(join(carpeta, e), { force: true });
    for (const m of dif.medios) if (existsSync(join(despues, m.input))) cpSync(join(despues, m.input), join(carpeta, m.input), { recursive: true });
    for (const f of dif.fotosBorradas) rmSync(join(carpeta, f), { force: true });
  };
  const r = await banco.probar(ponerCambio, baseRota, (carpeta) => {
    // páginas que cambian de dirección o desaparecen (enlaces ya compartidos que darían error)
    if (dif.entradasNuevas.length || dif.entradasBorradas.length || dif.cambios.length) pares = emparejar(paginasHtml(join(banco.base, cfg.salida)), paginasHtml(join(carpeta, cfg.salida)));
    textoDespues = [...paginasHtml(join(carpeta, cfg.salida)).values()].join(" ");
    gpsDespues = fotosConUbicacion(join(carpeta, cfg.salida));
    htmlDespues = htmlDeLaWeb(join(carpeta, cfg.salida));
    rutasDespues = rutasDeLaWeb(join(carpeta, cfg.salida));
    huellasDespues = huellas(join(carpeta, cfg.salida));
    // copia de la web generada con el cambio, para las capturas (la carpeta de trabajo se repone después)
    if (capturas) {
      rmSync(copiaDespues, { recursive: true, force: true });
      cpSync(join(carpeta, cfg.salida), copiaDespues, { recursive: true, filter: (f) => !/node_modules|\.git(\/|$)/.test(f) });
    }
  });
  // Arreglo con un clic (segunda tanda, mejora 2): si un texto rompe la web, el mismo texto recortado
  const arreglo: Arreglo = { textos: [], fotos: [], huellas: {} };
  if (dirArreglo && r.problemas.length) {
    // el texto que más ha crecido (de 10 letras o más); se corta por palabras, o por letras si es una sola
    const c = dif.cambios.filter((x) => typeof x.despues === "string" && x.despues.trim().length >= 10 && x.despues.length > (typeof x.antes === "string" ? x.antes.length : 0)).sort((a, b) => String(b.despues).length - String(a.despues).length)[0];
    if (c) {
      const por = c.despues.trim().split(/\s+/).length >= 2 ? "palabras" : "letras";
      const total = por === "palabras" ? c.despues.trim().split(/\s+/).length : [...c.despues.trim()].length;
      const prueba = (n: number) => (carpeta: string) => {
        ponerCambio(carpeta);
        cambiarDatos(carpeta, c.archivo, c.formato, c.ruta, () => textoRecortado(c.despues, n, por));
      };
      const corte = await buscarCorte(total, async (n) => (await banco.probar(prueba(n), baseRota)).problemas.length > 0);
      if (corte) {
        const propuesto = textoRecortado(c.despues, corte, por);
        mkdirSync(dirname(join(dirArreglo, c.archivo)), { recursive: true });
        cpSync(join(despues, c.archivo), join(dirArreglo, c.archivo));
        cambiarDatos(dirArreglo, c.archivo, c.formato, c.ruta, () => propuesto);
        arreglo.textos.push({ etiqueta: c.etiqueta, archivo: c.archivo, antes: c.despues, propuesto });
      }
    }
  }
  // el mismo dato en toda la web (ronda 8): el teléfono, correo o perfil viejo que sigue en otro sitio
  const repetidos = avisosDeDatosRepetidos({ cambios: dif.cambios, campos: textosDelPanel(despues, dif.archivos), paginas: htmlDespues });
  avisos.push(...repetidos.avisos);
  if (dirArreglo)
    for (const a of repetidos.arreglos) {
      const destino = join(dirArreglo, a.archivo);
      if (!existsSync(destino)) {
        mkdirSync(dirname(destino), { recursive: true });
        cpSync(join(despues, a.archivo), destino);
      }
      cambiarDatos(dirArreglo, a.archivo, dif.archivos.find((x) => x.archivo === a.archivo)!.formato, a.ruta, () => a.propuesto);
      arreglo.textos.push({ etiqueta: a.etiqueta, archivo: a.archivo, antes: a.antes, propuesto: a.propuesto, repetido: a.dato });
    }
  await banco.cerrar();
  // Si la versión publicada ya no se generaba, no hay con qué comparar: cuenta todo lo de la nueva.
  const problemas = sinRecorteDeAntes(r.problemas, banco.problemasBase, dif.cambios);
  avisos.push(...avisosDelDetector(problemas, r.log, dif.cambios, dif.archivos, dif.fotosNuevas));
  // Ubicación GPS de una foto subida: si la web generada no tiene más fotos con ubicación que la publicada,
  // es que la web la quita al rehacer las fotos y el aviso sobra (Ampliación 4). En webs que publican las
  // fotos tal cual (sin generar, o desde la raíz), la foto llega con su ubicación y el aviso se queda.
  if (gpsDespues >= 0 && gpsDespues <= fotosConUbicacion(join(banco.base, cfg.salida)))
    for (let i = avisos.length - 1; i >= 0; i--) if (/ubicación GPS/.test(avisos[i].que)) avisos.splice(i, 1);
  // Si la web no se ha podido generar, no hay páginas nuevas con las que comparar: sin esto, cada página
  // salía como «ya no existe» (hasta 120 avisos falsos en un caso real del estudio, Evidencias 23).
  if (problemas.some((p) => ["no-publica", "frenado"].includes(p.tipo))) pares = [];
  // «¿se ve el cambio?»: solo si la web se ha generado bien (si no, ya hay un aviso más grave)
  let peligro: { antes: Map<string, string>; despues: Map<string, string> } = { antes: htmlDeLaWeb(join(banco.base, cfg.salida)), despues: htmlDespues };
  if (textoDespues && !problemas.some((p) => ["no-publica", "frenado", "no-carga"].includes(p.tipo))) {
    // En una web sin paso de generar, el texto lo pone el JavaScript al abrirse: hay que mirarlo en el navegador
    // (lo mismo si se genera algo, pero el HTML sale idéntico: los datos van en un JSON aparte que lee la página)
    const base = huellas(join(banco.base, cfg.salida));
    const sinGenerar = !cfg.construir.trim() || [...htmlDespues.keys()].every((p) => base.get(p) === huellasDespues.get(p));
    const paginas = cfg.paginas ?? ["index.html"];
    const [pintadaAntes, pintadaDespues] = [new Map<string, string>(), new Map<string, string>()]; // las páginas, ya con el JavaScript hecho
    const textoAntes = sinGenerar ? await textoPintado(join(antes, cfg.salida), paginas, pintadaAntes) : [...paginasHtml(join(banco.base, cfg.salida)).values()].join(" ");
    if (sinGenerar) textoDespues = await textoPintado(join(despues, cfg.salida), paginas, pintadaDespues);
    if (sinGenerar) peligro = { antes: pintadaAntes, despues: pintadaDespues };
    const datos: Record<string, any> = {};
    const hermanas: Record<string, string[]> = {};
    const datosAntes: Record<string, any> = {};
    for (const f of dif.archivos.filter((a) => dif.cambios.some((c) => c.archivo === a.archivo))) {
      datos[f.archivo] = leerDatos(join(despues, f.archivo), f.formato);
      if (existsSync(join(antes, f.archivo))) datosAntes[f.archivo] = leerDatos(join(antes, f.archivo), f.formato);
      if (dif.entradasNuevas.includes(f.archivo)) {
        const carpetaEntrada = dirname(f.archivo);
        hermanas[f.archivo] = dif.archivos
          .filter((a) => dirname(a.archivo) === carpetaEntrada && !dif.entradasNuevas.includes(a.archivo))
          .flatMap((a) => Object.values(leerDatos(join(antes, a.archivo), a.formato) ?? {}).filter((v): v is string => typeof v === "string"));
      }
    }
    // terceros (YouTube, Google Maps, Instagram…) que la web empieza a cargar por lo que pegó el cliente
    avisos.push(...avisosDeTerceros({ antes: [...htmlDeLaWeb(join(banco.base, cfg.salida)).values()], despues: [...htmlDespues.values()], cambios: dif.cambios }));
    avisos.push(...avisosDeVisibilidad({ cambios: dif.cambios, textoAntes, textoDespues, datos, hermanas, datosAntes, htmlDespues: [...htmlDespues.values()].join("\n"), ahora: new Date() }));
    // código pegado a medias que se traga el resto de la página (ronda 11): sustituye al «no aparece en la web» de ese campo
    const cambiados = new Set(dif.cambios.map((c) => c.etiqueta));
    const comido = await avisosDeComido({ cambios: dif.cambios, textos: textosDelPanel(despues, dif.archivos).filter((t) => !cambiados.has(t.etiqueta)), antes: htmlDeLaWeb(join(banco.base, cfg.salida)), despues: htmlDespues });
    for (const a of comido) for (let i = avisos.length - 1; i >= 0; i--) if (avisos[i].donde === a.donde && !avisos[i].grave) avisos.splice(i, 1);
    avisos.push(...comido);
    if (!comido.length) avisos.push(...avisosDeCodigoALaVista(dif.cambios, textoDespues));
    avisos.push(...avisosDeMarcasALaVista(dif.cambios, textoDespues));
    // enlaces a páginas de la propia web que no existen (solo si la web se genera: si no, no se sabe qué hay)
    if (!sinGenerar) avisos.push(...avisosDeEnlacesPerdidos(dif.cambios, htmlDespues, (ruta) => rutasDespues.has(ruta), rutasDeLaWeb(join(banco.base, cfg.salida))));
    // ronda 6, mejora 7: frases que Marcos no quiere que desaparezcan (no frena: puede ser a propósito)
    for (const f of frasesPerdidas(textoAntes, textoDespues, cfg.frases ?? []))
      avisos.push({ grave: false, donde: "La web", que: `con este cambio ya no sale «${f}» en ninguna página`, hacer: "Si lo has quitado a propósito, no pasa nada; si no, vuelve a ponerlo en el panel", general: true });
  }
  // código que se ejecuta, metido desde el panel (alguien que ha entrado con el correo del cliente)
  const peligros = await avisosDePeligro({ cambios: dif.cambios, ...peligro });
  for (const a of peligros) for (let i = avisos.length - 1; i >= 0; i--) if (avisos[i].donde === a.donde && !avisos[i].grave) avisos.splice(i, 1); // ya está dicho lo importante
  avisos.push(...peligros);
  // si la web tiene archivo de redirecciones, se añaden en la versión nueva (el flujo de GitHub lo sube)
  if (cfg.redirecciones) anadirRedirecciones(despues, cfg.redirecciones, pares);
  const seVan = pares.filter((p) => !p.a).map((p) => p.de);
  const htmlAntes = seVan.length > 1 ? htmlDeLaWeb(join(banco.base, cfg.salida)) : new Map<string, string>();
  const enlazaAOtraQueSeVa = (de: string) => {
    const pagina = [...htmlAntes.keys()].find((p) => urlDePagina(p) === de);
    return !!pagina && enlazaA(htmlAntes.get(pagina)!, pagina, seVan.filter((p) => p !== de));
  };
  avisos.push(...avisosDeRedirecciones(sinLasQueBorro(pares, dif.entradasBorradas.filter((e) => !dif.renombradas.some((r) => r.de === e)).length, enlazaAOtraQueSeVa), !!cfg.redirecciones, dif.entradasBorradas.length > 0));

  // la página que se enseña en la vista previa: donde se ve el cambio
  const paginaVista = capturas && existsSync(copiaDespues) ? elegirPagina(paginasHtml(join(banco.base, cfg.salida)), paginasHtml(copiaDespues), dif.cambios) : undefined;
  // velocidad y Google (segunda tanda, mejora 4): solo lo que empeora en esa página; no frena
  if (paginaVista && !problemas.some((p) => ["no-publica", "frenado", "no-carga"].includes(p.tipo))) {
    try {
      const [ma, md] = [await medirPagina(join(banco.base, cfg.salida), paginaVista), await medirPagina(copiaDespues, paginaVista)];
      avisos.push(...avisosDeRendimiento(ma, md, `/${paginaVista.replace(/index\.html$/, "")}`));
    } catch (e) {
      console.log(`(no se pudo medir la página: ${(e as Error).message})`);
    }
    // ronda 6, mejora 8: accesibilidad (axe-core), solo lo que empeora con el cambio; no frena
    try {
      const [aa, ad] = [await revisarAccesibilidad(join(banco.base, cfg.salida), paginaVista), await revisarAccesibilidad(copiaDespues, paginaVista)];
      avisos.push(...avisosDeAccesibilidad(aa, ad, `/${paginaVista.replace(/index\.html$/, "")}`));
    } catch (e) {
      console.log(`(no se pudo revisar la accesibilidad: ${(e as Error).message})`);
    }
  }
  const m = escribirMensaje({ nombreWeb: cfg.nombre, cambios: dif.cambios, entradasNuevas: dif.entradasNuevas, entradasBorradas: dif.entradasBorradas, renombradas: dif.renombradas, fotosNuevas: dif.fotosNuevas, fotosBorradas: dif.fotosBorradas, avisos: sinRarosRepetidos(avisos), problemas, log: r.log });
  // capturas del móvil antes y después de la página donde se ve el cambio (van adjuntas en el correo)
  let vistaPrevia: number | undefined;
  if (capturas && existsSync(copiaDespues)) {
    try {
      const pagina = paginaVista!;
      const deTexto = dif.cambios.find((c) => typeof c.despues === "string" || typeof c.antes === "string") ?? {};
      const [pngAntes, pngDespues] = await capturasAntesDespues(join(banco.base, cfg.salida), copiaDespues, pagina, capturas, deTexto);
      m.texto += `\n📱 Van adjuntas dos capturas del móvil de la página «/${pagina.replace(/index\.html$/, "")}»: **antes.png** (como está ahora la web) y **despues.png** (con tu cambio).\n`;
      // vista previa (segunda tanda, mejora 1): las dos juntas, con lo que cambia recuadrado en rojo
      const { zonas } = await compararCapturas(pngAntes, pngDespues, join(capturas, "comparacion.png"), m.bloquea ? "Ahora" : "Antes"); // publicado, lo de «ahora» ya es el cambio
      vistaPrevia = zonas.length;
      m.texto += `\n🔍 Y **comparacion.png**: las dos juntas, ${zonas.length ? "con lo que cambia recuadrado en rojo" : "aunque en esa pantalla no se ve ninguna diferencia"}.\n`;
    } catch (e) {
      console.log(`(no se pudieron hacer las capturas: ${(e as Error).message})`);
    }
  }
  // dibujo del panel con el campo que hay que arreglar marcado en rojo (mejora 4); va adjunto como panel.png
  if (capturas && m.bloquea) {
    try {
      const hecho = await dibujarPanel(m.avisos, dif.cambios, dif.archivos, despues, join(capturas, "panel.png"));
      if (hecho) m.texto += `\n📝 Va adjunta **panel.png**: un dibujo de tu panel con el campo que hay que arreglar marcado en rojo (${hecho}).\n`;
    } catch (e) {
      console.log(`(no se pudo dibujar el panel: ${(e as Error).message})`);
    }
  }
  // Arreglo con un clic: fotos con ubicación (si la web la publica), de lado o enormes, rehechas
  if (dirArreglo) {
    for (const f of dif.fotosNuevas) {
      let que: string[];
      try {
        que = fotoAArreglar(leerFoto(join(despues, f)));
      } catch {
        continue;
      }
      const nombre = f.split("/").pop()!;
      // la ubicación solo cuenta si queda su aviso (si la web la quita al generar, ya se ha retirado)
      if (!m.avisos.some((a) => /ubicación GPS/.test(a.que) && a.donde.includes(nombre))) que = que.filter((q) => q !== "quitar la ubicación");
      if (!que.length) continue;
      try {
        const nueva = await rehacerFoto(join(despues, f), join(dirArreglo, f));
        const d = leerFoto(join(despues, f));
        arreglo.fotos.push({ archivo: f, que, antes: { ancho: d.ancho, alto: d.alto, bytes: d.bytes }, despues: nueva });
      } catch (e) {
        console.log(`(no se pudo rehacer la foto ${f}: ${(e as Error).message})`);
      }
    }
    for (const a of [...arreglo.textos, ...arreglo.fotos]) arreglo.huellas[a.archivo] = huellaGit(readFileSync(join(despues, a.archivo)));
    if (arreglo.textos.length || arreglo.fotos.length) {
      writeFileSync(join(dirArreglo, "arreglo.json"), JSON.stringify(arreglo, null, 2));
      m.texto += `\n🛠️ Hay un arreglo preparado (para quien te lleva la web): ${frasesDelArreglo(arreglo).join("; ")}.\n`;
    }
  }
  // Ronda 6, mejora 5: si no rompe nada pero toca algo delicado (precio, teléfono, borrar una página…), no se
  // publica: espera el visto bueno de Marcos. «--aprobado» = Marcos ya lo ha visto (botón de la app).
  const delicados = !m.bloquea && !process.argv.includes("--aprobado") ? cambiosDelicados(dif, cfg.delicados) : [];
  if (delicados.length)
    m.texto = [`# ⏸️ ${cfg.nombre}: el cambio está bien, pero espera el visto bueno de quien te lleva la web`, "", "Toca algo que quien te lleva la web quiere ver antes de publicarlo:", "", ...delicados.map((d) => `- ${d}`), "", "La web sigue como estaba hasta que lo apruebe desde la app del Guardián.", "", m.texto.replace(/^# .*\n+/, "")].join("\n");
  // el nombre de quien lleva la web, en todo lo que se va a leer: el informe, el correo y la app
  m.texto = conNombre(m.texto, cfg.marca?.nombre);
  for (const a of m.avisos) Object.assign(a, { que: conNombre(a.que, cfg.marca?.nombre), hacer: conNombre(a.hacer, cfg.marca?.nombre) });
  if (informe) writeFileSync(informe, m.texto);
  // el correo para el cliente (ronda 18): lo mismo, pero solo lo que él tiene que hacer
  const correo = arg("correo");
  if (correo && (m.avisos.length || delicados.length)) {
    const repo = process.env.GITHUB_REPOSITORY;
    const adjuntos = ["panel.png", "comparacion.png"].filter((f) => capturas && existsSync(join(capturas, f)) && (f !== "comparacion.png" || vistaPrevia)); // dos fotos iguales no dicen nada
    const html = htmlDelCorreo({ web: cfg.nombre, avisos: m.avisos, cambios: dif.cambios.map((c) => ({ campo: c.etiqueta, antes: corto(c.antes), despues: corto(c.despues) })), panel: repo && `https://app.pagescms.org/github/${repo}/contenido`, marca: cfg.marca, adjuntos, sinPublicar: cambiosSinPublicar(antes, despues), espera: delicados });
    writeFileSync(correo, html);
    writeFileSync(correo.replace(/\.html$/, "") + ".txt", textoDelCorreo(html));
  }
  guardarJson({
    version: 1,
    web: cfg.nombre,
    fecha: new Date().toISOString(),
    veredicto: m.bloquea ? "frenado" : delicados.length ? "esperando" : m.avisos.length ? "publicado-con-avisos" : "publicado",
    delicados: delicados.length ? delicados : undefined,
    cambios: dif.cambios.map((c) => ({ campo: c.etiqueta, antes: corto(c.antes), despues: corto(c.despues) })),
    nuevas: dif.entradasNuevas,
    borradas: dif.entradasBorradas,
    fotosNuevas: dif.fotosNuevas,
    fotosBorradas: dif.fotosBorradas,
    avisos: m.avisos.map((a) => ({ grave: a.grave, donde: a.donde, que: a.que, hacer: a.hacer })),
    segundos: Math.round((Date.now() - inicio) / 1000),
    vistaPrevia,
    arreglo: arreglo.textos.length || arreglo.fotos.length ? frasesDelArreglo(arreglo) : undefined,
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
