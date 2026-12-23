// App del Guardián: un panel web para manejar el Cliente Torpe y el Guardián sin terminal.
//
//   npm run app            → http://localhost:4321
//   PUERTO=5000 npm run app
//
// Servidor con node:http, sin frameworks: cada ruta es una función que devuelve el HTML de la página.
// Solo escucha en el propio ordenador (127.0.0.1 y ::1, que es lo mismo en IPv6): todavía no hay usuarios ni contraseñas.
import { cambiarCallado } from "../revision/guardar.js";
import { informeParaObsidian, lanzarRevision, paginaRevision, revisarSiToca } from "./paginas/revision.js";
import { createServer, IncomingMessage, ServerResponse } from "node:http";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { borrarRamasViejas, edadDeLoServido, guardarToken, imagenDelArtefacto, falloDeGitHub, modoSinInternet, problemasDeLaVigilancia, vaciarCache } from "./github.js";
import { empaquetarDatos } from "./llevar-datos.js";
import { empezarDeNuevo, hojaAntes, paginaAntes, pdfAntes } from "./paginas/antes-despues.js";
import { paginaToken, traerDatos } from "./paginas/token.js";
import { buscarWeb, leerWebs } from "./registro.js";
import { estadoWeb, explicarErrorGitHub, novedades } from "./estado.js";
import { avisos, tarea } from "./tareas.js";
import { fallo, html, lineaEdad, lineaSinInternet, pagina } from "./vista.js";
import { aprobarCambio, correoWeb, informeMensualPdf, deshacerWeb, historialWeb, proponerArreglo, informeWeb, instalarWeb, mensualWeb, misWebs, proponerArregloCss, proponerGuardian, proponerReglas, reglasWeb, resumenWeb } from "./paginas/webs.js";
import { anadir, formularioAnadir, paginaTarea, resultadoDe } from "./paginas/anadir.js";
import { aprender } from "../cliente-torpe/aprendido.js";
import { cifras } from "./paginas/cifras.js";
import { bandeja } from "./paginas/bandeja.js";
import { comoFunciona } from "./paginas/como.js";
import { impreso, paginaCarta, pdfCarta } from "./paginas/carta.js";
import { apuntarPersona, borrarPersona, empezarPersona, paginaBloqueada, paginaPersona, paginaUsuarios, pruebaEnMarcha, tablasUsuarios, valeEnPrueba } from "./paginas/usuarios.js";
import { anadirMaterial, cambiarMaterial, paginaMaterial } from "./paginas/material.js";
import { anadirCliente, cambiarCliente, paginaClientes } from "./paginas/clientes.js";
import { archivoMaqueta, borrarMaqueta, convertirMaqueta, fotoMaqueta, guardarFoto, imagenMaqueta, paginaMaqueta, vistaMaqueta } from "./paginas/maqueta.js";
import { paginaResenas, pdfResenas, vistaResenas } from "./paginas/resenas.js";
import { paginaNueva, pdfNueva, vistaNueva } from "./paginas/nueva.js";
import { paginaPresupuesto, pdfPresupuesto, vistaPresupuesto } from "./paginas/presupuesto.js";
import { fotoDemo, guardarDemo, paginaDemo, vistaDemo } from "./paginas/demo.js";
import { archivoLegal, paginaLegal, vistaLegal } from "./paginas/legal.js";
import { paginaPanelHecho, paginaPonerPanel, ponerPanelTarea, portadaDelPanel } from "./paginas/poner-panel.js";
import { aligerarFotos, archivoExamen, archivoMudanza, errorEntrega, examinar, fotoAligerada, fotoSinUsar, guiaEntrega, marcarEntrega, mudar, paginaAviso, paginaBuscar, paginaComparar, paginaEntrega, paginaExamen, paginaExaminar, paginaFotos, paginaMudanza, paginaMudanzaDe, paginaTiempo, pdfComparar, portadaHerramientas, prepararEntrega, quitarExamen, proponerBorrarFotos, proponerAviso, proponerCambio, proponerFotos, proponerMudanza, proponerRecuperar } from "./paginas/herramientas.js";
import { paginaExcel, plantillaExcel, proponerExcel } from "./paginas/excel.js";
import { repasar } from "./repasar.js";
import { marcar } from "./uso-real.js";
import { aceptar, quitarAceptado } from "./aceptados.js";
import { archivoMiniatura, encenderFotos } from "./miniatura.js";
import { formularioProbar, probar } from "./paginas/probar.js";
import { lineaReiniciar, vigilarCodigo } from "./version.js";

/** A dónde volver tras un botón: solo pantallas de la app (nunca una dirección de fuera). */
const volverA = (v: string | undefined, web: string) => (v && /^\/(web\/[\w-]+(\/[\w-]+)?(\?[\w=&-]*)?)?$/.test(v) ? v : `/web/${web}`);

const ESTATICO = join(dirname(fileURLToPath(import.meta.url)), "estatico");
// Si se baja código nuevo con la app abierta, se avisa de que hay que reiniciarla (version.ts).
const codigoCambiado = vigilarCodigo(join(dirname(fileURLToPath(import.meta.url)), ".."));
const TIPOS: Record<string, string> = { css: "text/css; charset=utf-8", js: "text/javascript; charset=utf-8", woff2: "font/woff2", svg: "image/svg+xml" };

type Respuesta = { estado?: number; html?: string; json?: unknown; redirigir?: string; png?: Buffer; jpg?: Buffer; pdf?: { datos: Buffer; nombre: string }; xlsx?: { datos: Buffer; nombre: string }; texto?: { datos: Buffer; nombre: string } };
type Ruta = [RegExp, "GET" | "POST", (m: RegExpMatchArray, req: IncomingMessage, url: URL) => Promise<Respuesta | undefined> | Respuesta | undefined];

const conWeb = (f: (w: NonNullable<ReturnType<typeof buscarWeb>>, m: RegExpMatchArray, url: URL) => Promise<string | undefined> | string | undefined) => async (m: RegExpMatchArray, _req: IncomingMessage, url: URL) => {
  const w = buscarWeb(m[1]);
  if (!w) return undefined;
  const h = await f(w, m, url);
  return h ? { html: h } : undefined;
};

const RUTAS: Ruta[] = [
  [/^\/$/, "GET", async () => ({ html: await misWebs() })],
  [/^\/web\/([\w-]+)$/, "GET", conWeb((w) => resumenWeb(w))],
  [/^\/web\/([\w-]+)\/informe$/, "GET", conWeb((w) => (w.resultados ? informeWeb(w) : undefined))],
  [/^\/web\/([\w-]+)\/reglas$/, "GET", conWeb((w) => (w.copia || w.resultados ? reglasWeb(w) : undefined))],
  [/^\/web\/([\w-]+)\/reglas-rapidas$/, "GET", (m) => ({ redirigir: `/web/${m[1]}/reglas` })], // su dirección de antes
  // vista previa de un cambio (segunda tanda, mejora 1): las imágenes que dejó el Guardián en GitHub
  [/^\/web\/([\w-]+)\/imagen\/(\d+)\/([\w-]+\.png)$/, "GET", async (m) => {
    const w = buscarWeb(m[1]);
    const png = w?.repo ? await imagenDelArtefacto(w.repo, Number(m[2]), m[3]).catch(() => undefined) : undefined;
    return png ? { png } : undefined;
  }],
  // la foto de la portada (miniatura.ts): solo la que ya esté hecha
  [/^\/web\/([\w-]+)\/portada\.jpg$/, "GET", (m) => {
    const w = buscarWeb(m[1]);
    return w && existsSync(archivoMiniatura(w.id)) ? { jpg: readFileSync(archivoMiniatura(w.id)) } : undefined;
  }],
  [/^\/web\/([\w-]+)\/deshacer$/, "GET", conWeb((w) => (w.repo ? deshacerWeb(w) : undefined))],
  [/^\/web\/([\w-]+)\/deshacer$/, "POST", async (m, req) => {
    const w = buscarWeb(m[1]);
    if (!w?.repo) return undefined;
    const v = await formulario(req);
    return { html: await deshacerWeb(w, v.hasta ?? "") };
  }],
  // ronda 6, mejora 3: «Está bien así» y «Volver a avisar» (solo avisos leves; vuelve a la pantalla de antes)
  [/^\/web\/([\w-]+)\/aceptar$/, "POST", async (m, req) => {
    const w = buscarWeb(m[1]);
    if (!w) return undefined;
    const v = await formulario(req);
    if (!v.donde || !v.que) return { estado: 400, html: pagina({ titulo: "Aviso no válido", cuerpo: fallo("No se ha apuntado nada", "Falta el aviso que quieres dar por bueno.", [`/web/${w.id}`, "Volver"]) }) };
    aceptar(w.id, { grave: false, donde: v.donde, que: v.que });
    return { redirigir: volverA(v.volver, w.id) };
  }],
  [/^\/web\/([\w-]+)\/volver-a-avisar$/, "POST", async (m, req) => {
    const w = buscarWeb(m[1]);
    if (!w) return undefined;
    const v = await formulario(req);
    if (v.firma) quitarAceptado(w.id, v.firma);
    return { redirigir: volverA(v.volver, w.id) };
  }],
  [/^\/web\/([\w-]+)\/aprobar\/(\d+)$/, "POST", conWeb((w, m) => aprobarCambio(w, Number(m[2])))], // ronda 6, mejora 5
  [/^\/web\/([\w-]+)\/arreglar\/(\d+)$/, "POST", conWeb((w, m) => proponerArreglo(w, Number(m[2])))],
  [/^\/web\/([\w-]+)\/historial$/, "GET", conWeb((w, _m, url) => historialWeb(w, url.searchParams.get("ver") ?? undefined, url.searchParams.get("cambio") ?? undefined))],
  [/^\/web\/([\w-]+)\/correo\/(\d+)$/, "GET", conWeb((w, m) => correoWeb(w, Number(m[2])))],
  // ronda 6, mejora 4: el informe del mes en PDF, con la marca de Marcos (la misma que manda el flujo del día 1)
  [/^\/web\/([\w-]+)\/mensual\.pdf$/, "GET", async (m, _r, url) => {
    const w = buscarWeb(m[1]);
    if (!w) return undefined;
    const r = await informeMensualPdf(w, url.searchParams.get("mes") ?? undefined);
    return { pdf: r };
  }],
  [/^\/web\/([\w-]+)\/mensual$/, "GET", conWeb((w, _m, url) => mensualWeb(w, url.searchParams.get("mes") ?? undefined))],
  [
    /^\/web\/([\w-]+)\/aprender\/(\d+)$/,
    "POST",
    async (m) => {
      const w = buscarWeb(m[1]);
      if (!w) return undefined;
      const p = (await estadoWeb(w)).pasos.find((x) => x.id === Number(m[2]));
      if (!p?.resultado) return undefined;
      return { redirigir: `/probar?aprendido=${aprender({ ...p.resultado, web: p.resultado.web || w.nombre })}` };
    },
  ],
  [/^\/web\/([\w-]+)\/guardian$/, "POST", conWeb((w) => proponerGuardian(w))],
  [/^\/web\/([\w-]+)\/veredicto\/(\d+)$/, "POST", async (m, req) => {
    const w = buscarWeb(m[1]);
    if (!w) return undefined;
    const v = await formulario(req);
    // solo «si» o «no»: un envío vacío o raro no debe contar como falsa alarma en las cifras del TFM
    if (v.acierto !== "si" && v.acierto !== "no") return { estado: 400, html: pagina({ titulo: "Respuesta no válida", cuerpo: fallo("No se ha apuntado nada", "Elige «Sí, era un fallo» o «No era un fallo».", [`/web/${w.id}/historial?cambio=${m[2]}`, "Volver al cambio"]) }) };
    // solo cambios que están en el historial de esa web y que el Guardián frenó o avisó (los que cuentan)
    const paso = (await estadoWeb(w)).pasos.find((x) => x.id === Number(m[2]));
    if (!paso || !["frenado", "publicado-con-avisos"].includes(paso.estado)) return { estado: 404, html: pagina({ titulo: "Cambio no encontrado", cuerpo: fallo("No se ha apuntado nada", "Ese cambio no está en el historial de esta web (o el Guardián no lo frenó ni avisó).", [`/web/${w.id}/historial`, "Volver al historial"]) }) };
    marcar({ web: w.id, paso: Number(m[2]), acierto: v.acierto === "si" });
    return { redirigir: `/web/${w.id}/historial?cambio=${m[2]}` };
  }],
  [/^\/web\/([\w-]+)\/reglas$/, "POST", async (m, req) => {
    const w = buscarWeb(m[1]);
    if (!w?.resultados && !w?.copia) return undefined;
    const v = await formulario(req);
    return { html: await proponerReglas(w, Object.entries(v).filter(([k]) => /^r\d+$/.test(k)).map(([, x]) => x)) };
  }],
  [/^\/web\/([\w-]+)\/ramas$/, "POST", async (m, req) => {
    const w = buscarWeb(m[1]);
    if (!w?.repo) return undefined;
    try {
      await borrarRamasViejas(w.repo);
      // se vuelve a la pantalla desde la que se pulsó
      return { redirigir: req.headers.referer?.endsWith("/pendiente") ? "/pendiente" : `/web/${w.id}` };
    } catch (e: any) {
      return { estado: 400, html: pagina({ titulo: "No se pudieron borrar", cuerpo: fallo("GitHub no deja borrar las ramas", "El token necesita permiso de escritura en «Contents».", ["/token", "Revisar el token"], e.message) }) };
    }
  }],
  [/^\/web\/([\w-]+)\/arreglo-css$/, "POST", async (m) => {
    const w = buscarWeb(m[1]);
    return w?.resultados ? { html: await proponerArregloCss(w) } : undefined;
  }],
  [/^\/web\/([\w-]+)\/repasar$/, "POST", (m) => {
    const w = buscarWeb(m[1]);
    if (!w) return undefined;
    const r = repasar(w);
    return r.tarea ? { redirigir: `/tarea/${r.tarea.id}` } : { estado: 400, html: pagina({ titulo: "Repasar", cuerpo: fallo("No se puede repasar", r.error!, [`/web/${w.id}`, "Volver"]) }) };
  }],
  [/^\/web\/([\w-]+)\/instalar$/, "GET", conWeb((w) => (w.resultados ? instalarWeb(w) : undefined))],
  [/^\/anadir$/, "GET", (_m, _r, url) => ({ html: formularioAnadir(undefined, Object.fromEntries(url.searchParams)) })],
  [
    /^\/anadir$/,
    "POST",
    async (_m, req) => {
      const v = await formulario(req);
      const r = anadir(v);
      return r.tarea ? { redirigir: `/tarea/${r.tarea.id}` } : { estado: 400, html: formularioAnadir(r.error, v) };
    },
  ],
  [/^\/tarea\/([\w-]+)$/, "GET", (m) => {
    const h = paginaTarea(m[1]);
    return h ? { html: h } : undefined;
  }],
  [/^\/probar$/, "GET", (_m, _r, url) => ({ html: formularioProbar(url.searchParams.get("web") ?? undefined, undefined, {}, url.searchParams.get("aprendido") ?? undefined) })],
  [
    /^\/probar$/,
    "POST",
    async (_m, req) => {
      const v = await formulario(req);
      const r = probar(v);
      return r.tarea ? { redirigir: `/tarea/${r.tarea.id}` } : { estado: 400, html: formularioProbar(v.web, r.error, v) };
    },
  ],
  // ronda 8: Herramientas
  [/^\/herramientas$/, "GET", () => ({ html: portadaHerramientas() })],
  [/^\/herramientas\/aviso$/, "GET", async (_m, _r, url) => ({ html: await paginaAviso(url.searchParams.get("web") ?? undefined) })],
  [/^\/herramientas\/aviso$/, "POST", async (_m, req) => ({ html: await proponerAviso(await formulario(req)) })],
  [/^\/herramientas\/tiempo$/, "GET", async (_m, _r, url) => ({ html: await paginaTiempo(url.searchParams.get("web") ?? undefined, url.searchParams.get("version") ?? undefined) })],
  [/^\/herramientas\/tiempo$/, "POST", async (_m, req) => ({ html: await proponerRecuperar(await formulario(req, LISTA_LARGA)) })],
  [/^\/herramientas\/buscar$/, "GET", async (_m, _r, url) => ({ html: await paginaBuscar(Object.fromEntries(url.searchParams)) })],
  [/^\/herramientas\/buscar$/, "POST", async (_m, req) => ({ html: await proponerCambio(await formulario(req, LISTA_LARGA)) })],
  [/^\/herramientas\/excel$/, "GET", async (_m, _r, url) => ({ html: await paginaExcel({ web: url.searchParams.get("web") ?? "", destino: url.searchParams.get("destino") ?? "" }) })],
  [/^\/herramientas\/excel$/, "POST", async (_m, req) => ({ html: await paginaExcel(await formulario(req, TABLA_MAXIMA)) })],
  [/^\/herramientas\/excel\/proponer$/, "POST", async (_m, req) => ({ html: await proponerExcel(await formulario(req, TABLA_MAXIMA)) })],
  [/^\/herramientas\/excel\/hoja\.xlsx$/, "GET", async (_m, _r, url) => {
    const xlsx = await plantillaExcel(url.searchParams.get("web") ?? "", url.searchParams.get("destino") ?? "", url.searchParams.get("llena") === "si");
    return xlsx && { xlsx };
  }],
  [/^\/herramientas\/revision$/, "GET", () => ({ html: paginaRevision() })],
  [/^\/herramientas\/revision$/, "POST", () => ({ redirigir: `/tarea/${lanzarRevision().id}` })],
  [/^\/herramientas\/revision\/informe\.md$/, "GET", () => {
    const texto = informeParaObsidian();
    return texto && { texto };
  }],
  [/^\/herramientas\/revision\/([\w-]+)\/callar$/, "POST", async (m, req) => {
    const { clave } = await formulario(req);
    if (buscarWeb(m[1]) && clave) cambiarCallado(m[1], clave);
    return { redirigir: "/herramientas/revision" };
  }],
  [/^\/herramientas\/examen$/, "GET", () => ({ html: paginaExaminar() })],
  [/^\/herramientas\/examen$/, "POST", async (_m, req) => {
    const v = await formulario(req);
    const r = examinar(v);
    return r.tarea ? { redirigir: `/tarea/${r.tarea.id}` } : { estado: 400, html: paginaExaminar(r.error, v) };
  }],
  [/^\/herramientas\/examen\/([\w.-]+)$/, "GET", (m) => {
    const h = paginaExamen(m[1]);
    return h ? { html: h } : undefined;
  }],
  // «Antes y después»: la hoja para el cliente cuando ya se ha arreglado su web (ronda 17)
  [/^\/herramientas\/examen\/([\w.-]+)\/antes$/, "GET", (m, _r, url) => {
    const h = paginaAntes(m[1], Object.fromEntries(url.searchParams));
    return h ? { html: h } : undefined;
  }],
  [/^\/herramientas\/examen\/([\w.-]+)\/antes\/vista$/, "GET", (m, _r, url) => {
    const h = hojaAntes(m[1], Object.fromEntries(url.searchParams));
    return h ? { html: h } : undefined;
  }],
  [/^\/herramientas\/examen\/([\w.-]+)\/antes\/antes-y-despues\.pdf$/, "GET", async (m, _r, url) => {
    const pdf = await pdfAntes(m[1], Object.fromEntries(url.searchParams));
    return pdf && { pdf };
  }],
  [/^\/herramientas\/examen\/([\w.-]+)\/antes\/empezar$/, "POST", (m) => {
    empezarDeNuevo(m[1]);
    return { redirigir: `/herramientas/examen/${m[1]}` };
  }],
  [/^\/herramientas\/examen\/([\w.-]+)\/quitar$/, "POST", (m) => {
    quitarExamen(m[1]);
    return { redirigir: "/herramientas/examen" };
  }],
  [/^\/herramientas\/examen\/([\w.-]+)\/examen\.pdf$/, "GET", (m) => {
    const datos = archivoExamen(m[1], "examen.pdf");
    return datos && { pdf: { datos, nombre: `examen-${m[1]}.pdf` } };
  }],
  [/^\/herramientas\/examen\/([\w.-]+)\/movil\.jpg$/, "GET", (m) => {
    const jpg = archivoExamen(m[1], "movil.jpg");
    return jpg && { jpg };
  }],
  [/^\/herramientas\/carta$/, "GET", async (_m, _r, url) => ({ html: await paginaCarta(Object.fromEntries(url.searchParams)) })],
  [/^\/herramientas\/carta\/vista$/, "GET", async (_m, _r, url) => {
    const h = await impreso(Object.fromEntries(url.searchParams));
    return h ? { html: h } : undefined;
  }],
  [/^\/herramientas\/carta\/carta\.pdf$/, "GET", async (_m, _r, url) => {
    const pdf = await pdfCarta(Object.fromEntries(url.searchParams));
    return pdf && { pdf };
  }],
  [/^\/cifras\/usuarios$/, "GET", () => ({ html: paginaUsuarios() })],
  [/^\/cifras\/usuarios$/, "POST", async (_m, req) => {
    const a = empezarPersona(await formulario(req));
    return a ? { redirigir: a } : undefined;
  }],
  [/^\/cifras\/usuarios\/resultados\.md$/, "GET", () => ({ texto: tablasUsuarios() })],
  [/^\/cifras\/usuarios\/(P\d+)$/, "GET", (m) => {
    const h = paginaPersona(m[1]);
    return h ? { html: h } : undefined;
  }],
  [/^\/cifras\/usuarios\/(P\d+)$/, "POST", async (m, req) => {
    const a = apuntarPersona(m[1], await formulario(req));
    return a ? { redirigir: a } : undefined;
  }],
  [/^\/cifras\/usuarios\/(P\d+)\/borrar$/, "POST", (m) => ({ redirigir: borrarPersona(m[1]) })],
  [/^\/herramientas\/material$/, "GET", (_m, _r, url) => ({ html: paginaMaterial(url.searchParams.get("cliente") ?? "") })],
  [/^\/herramientas\/material$/, "POST", async (_m, req) => ({ redirigir: anadirMaterial(await formulario(req)) })],
  [/^\/herramientas\/material\/([\w-]+)\/(cosa|pedido|quitar)$/, "POST", async (m, req) => ({ redirigir: cambiarMaterial(m[1], m[2], await formulario(req)) })],
  [/^\/herramientas\/nueva$/, "GET", (_m, _r, url) => ({ html: paginaNueva(url.searchParams.get("cliente") ?? "", url.searchParams.get("hoja") ?? "") })],
  [/^\/herramientas\/nueva\/vista$/, "GET", (_m, _r, url) => ({ html: vistaNueva(Object.fromEntries(url.searchParams)) })],
  [/^\/herramientas\/nueva\/presupuesto\.pdf$/, "POST", async (_m, req) => ({ pdf: await pdfNueva(await formulario(req)) })],
  [/^\/herramientas\/presupuesto\/([\w.-]+)$/, "GET", (m, _r, url) => {
    const h = paginaPresupuesto(m[1], url.searchParams.get("cliente") ?? "");
    return h ? { html: h } : undefined;
  }],
  [/^\/herramientas\/presupuesto\/([\w.-]+)\/vista$/, "GET", (m, _r, url) => {
    const h = vistaPresupuesto({ ...Object.fromEntries(url.searchParams), web: m[1] });
    return h ? { html: h } : undefined;
  }],
  [/^\/herramientas\/presupuesto\/([\w.-]+)\/presupuesto\.pdf$/, "POST", async (m, req) => {
    const pdf = await pdfPresupuesto({ ...(await formulario(req)), web: m[1] });
    return pdf && { pdf };
  }],
  // «Así quedaría tu web»: las fotos llegan ya reducidas por el navegador, de una en una
  [/^\/herramientas\/maqueta$/, "GET", (_m, _r, url) => ({ html: paginaMaqueta(Object.fromEntries(url.searchParams)) })],
  [/^\/herramientas\/maqueta\/vista$/, "GET", (_m, _r, url) => ({ html: vistaMaqueta(Object.fromEntries(url.searchParams)) })],
  [/^\/herramientas\/maqueta\/foto$/, "POST", async (_m, req) => {
    const json = guardarFoto(await formulario(req, 8_000_000));
    return json ? { json } : { estado: 400, json: { error: "No es una foto" } };
  }],
  [/^\/herramientas\/maqueta\/foto\/([0-9a-f]{16})\.jpg$/, "GET", (m) => {
    const jpg = fotoMaqueta(m[1]);
    return jpg && { jpg };
  }],
  [/^\/herramientas\/maqueta\/archivo$/, "POST", async (_m, req) => ({ texto: archivoMaqueta(await formulario(req)) })],
  [/^\/herramientas\/maqueta\/imagen$/, "POST", async (_m, req) => ({ texto: await imagenMaqueta(await formulario(req)) })],
  [/^\/herramientas\/maqueta\/convertir$/, "POST", async (_m, req) => ({ html: convertirMaqueta(await formulario(req)) })],
  [/^\/herramientas\/maqueta\/([\w-]+)\/borrar$/, "POST", (m) => ({ redirigir: borrarMaqueta(m[1]) })],
  [/^\/herramientas\/clientes$/, "GET", () => ({ html: paginaClientes() })],
  [/^\/herramientas\/clientes$/, "POST", async (_m, req) => ({ redirigir: anadirCliente(await formulario(req)) })],
  [/^\/herramientas\/clientes\/([\w-]+)\/(fase|hecho|siguiente|trato|pago\/\d|cuotas|cuotas-no|fijo|quitar)$/, "POST", async (m, req, url) => ({ redirigir: cambiarCliente(m[1], m[2], await formulario(req), url.searchParams.get("desde") ?? "") })],
  [/^\/herramientas\/resenas$/, "GET", (_m, _r, url) => ({ html: paginaResenas(Object.fromEntries(url.searchParams)) })],
  [/^\/herramientas\/resenas\/vista$/, "GET", (_m, _r, url) => ({ html: vistaResenas(Object.fromEntries(url.searchParams)) })],
  [/^\/herramientas\/resenas\/cartel\.pdf$/, "POST", async (_m, req) => pdfResenas(await formulario(req))],
  [/^\/herramientas\/demo$/, "GET", () => ({ html: paginaDemo() })],
  [/^\/herramientas\/demo$/, "POST", async (_m, req) => {
    const v = await formulario(req);
    const r = guardarDemo(v);
    return r.tarea ? { redirigir: `/tarea/${r.tarea.id}` } : { estado: 400, html: paginaDemo(r.error, v) };
  }],
  [/^\/herramientas\/demo\/vista$/, "GET", (_m, _r, url) => ({ html: vistaDemo(Object.fromEntries(url.searchParams)) })],
  [/^\/herramientas\/demo\/img\/([\w-]+\.jpg)$/, "GET", (m) => {
    const jpg = fotoDemo(m[1]);
    return jpg && { jpg };
  }],
  [/^\/herramientas\/legal$/, "GET", (_m, _r, url) => ({ html: paginaLegal(url.searchParams.get("web") ?? undefined) })],
  [/^\/herramientas\/legal\/vista$/, "GET", (_m, _r, url) => ({ html: vistaLegal(Object.fromEntries(url.searchParams)) })],
  [/^\/herramientas\/legal\/archivo$/, "POST", async (_m, req) => {
    const texto = archivoLegal(await formulario(req));
    return texto && { texto };
  }],
  [/^\/herramientas\/panel$/, "GET", () => ({ html: paginaPonerPanel() })],
  [/^\/herramientas\/panel$/, "POST", async (_m, req) => {
    const v = await formulario(req);
    const r = ponerPanelTarea(v);
    return r.tarea ? { redirigir: `/tarea/${r.tarea.id}` } : { estado: 400, html: paginaPonerPanel(r.error, v) };
  }],
  [/^\/herramientas\/panel\/([a-z0-9-]+)$/, "GET", (m) => {
    const h = paginaPanelHecho(m[1]);
    return h ? { html: h } : undefined;
  }],
  [/^\/herramientas\/panel\/([a-z0-9-]+)\/portada\.jpg$/, "GET", (m) => {
    const jpg = portadaDelPanel(m[1]);
    return jpg && { jpg };
  }],
  [/^\/herramientas\/comparar$/, "GET", (_m, _r, url) => ({ html: paginaComparar(url.searchParams.getAll("web")) })],
  [/^\/herramientas\/comparar\/comparacion\.pdf$/, "GET", async (_m, _r, url) => {
    const pdf = await pdfComparar(url);
    return pdf && { pdf };
  }],
  [/^\/herramientas\/mudanza$/, "GET", () => ({ html: paginaMudanza() })],
  [/^\/herramientas\/mudanza$/, "POST", async (_m, req) => {
    const v = await formulario(req);
    const r = mudar(v);
    return r.tarea ? { redirigir: `/tarea/${r.tarea.id}` } : { estado: 400, html: paginaMudanza(r.error, v) };
  }],
  [/^\/herramientas\/mudanza\/([\w.-]+)$/, "GET", (m) => {
    const h = paginaMudanzaDe(m[1]);
    return h ? { html: h } : undefined;
  }],
  [/^\/herramientas\/mudanza\/[\w.-]+\/archivo$/, "POST", async (_m, req) => ({ texto: archivoMudanza(await formulario(req, LISTA_LARGA)) })],
  [/^\/herramientas\/mudanza\/([\w.-]+)\/proponer$/, "POST", async (m, req) => ({ html: await proponerMudanza(m[1], await formulario(req, LISTA_LARGA)) })],
  [/^\/herramientas\/entrega$/, "GET", async (_m, _r, url) => ({ html: await paginaEntrega(url.searchParams.get("web") ?? undefined) })],
  [/^\/herramientas\/entrega$/, "POST", async (_m, req) => {
    const r = await prepararEntrega(await formulario(req));
    return r.tarea ? { redirigir: `/tarea/${r.tarea.id}` } : { estado: 400, html: errorEntrega(r.error!) };
  }],
  [/^\/herramientas\/entrega\/([\w-]+)\/marcar$/, "POST", async (m, req) => {
    marcarEntrega(m[1], (await formulario(req)).que ?? "");
    return { redirigir: `/herramientas/entrega?web=${m[1]}` };
  }],
  [/^\/herramientas\/entrega\/([\w-]+)\/guia\.pdf$/, "GET", (m) => {
    const pdf = guiaEntrega(m[1]);
    return pdf && { pdf };
  }],
  [/^\/herramientas\/fotos\/borrar$/, "POST", async (_m, req) => ({ html: await proponerBorrarFotos(await formulario(req)) })],
  [/^\/herramientas\/fotos\/([\w-]+)\/sin-usar\/(\d+)$/, "GET", (m) => {
    const jpg = fotoSinUsar(m[1], Number(m[2]));
    return jpg && { jpg };
  }],
  [/^\/herramientas\/fotos$/, "GET", (_m, _r, url) => ({ html: paginaFotos(url.searchParams.get("web") ?? undefined) })],
  [/^\/herramientas\/fotos$/, "POST", async (_m, req) => {
    const t = aligerarFotos(await formulario(req));
    return t && { redirigir: `/tarea/${t.id}` };
  }],
  [/^\/herramientas\/fotos\/proponer$/, "POST", async (_m, req) => ({ html: await proponerFotos(await formulario(req)) })],
  [/^\/herramientas\/fotos\/([\w-]+)\/(antes|despues)\/(\d+)$/, "GET", (m) => {
    const f = fotoAligerada(m[1], m[2] as "antes" | "despues", Number(m[3]));
    return f && (f.png ? { png: f.datos } : { jpg: f.datos });
  }],
  [/^\/cifras$/, "GET", async () => ({ html: await cifras() })],
  [/^\/pendiente$/, "GET", async () => ({ html: await bandeja() })],
  [/^\/como-funciona$/, "GET", async () => ({ html: await comoFunciona() })],
  // mejora 7: lo que la pantalla pregunta sola cada minuto (frenados y si ha llegado algo nuevo)
  [/^\/novedades$/, "GET", async () => ({ json: novedades(await Promise.all(leerWebs().filter((w) => w.repo).map((w) => estadoWeb(w)))) })],
  [
    /^\/aprender$/,
    "POST",
    async (_m, req) => {
      const v = await formulario(req);
      const t = tarea(v.tarea ?? "");
      const r = t && resultadoDe(t);
      if (!r) return undefined;
      const nuevos = aprender(r);
      return { redirigir: `/probar?web=${encodeURIComponent(t.webId.replace(/^probar-/, ""))}&aprendido=${nuevos}` };
    },
  ],
  [/^\/datos\/mis-datos\.zip$/, "GET", () => ({ texto: { datos: empaquetarDatos(), nombre: `guardian-mis-datos-${new Date().toLocaleDateString("sv-SE")}.zip` } })],
  [/^\/datos\/traer$/, "POST", async (_m, req) => ({ html: traerDatos(await formulario(req, 90_000_000)) })],
  [/^\/token$/, "GET", () => ({ html: paginaToken() })],
  [
    /^\/token$/,
    "POST",
    async (_m, req) => {
      const r = await guardarToken((await formulario(req)).token ?? "");
      return r.error ? { estado: 400, html: paginaToken({ error: r.error }) } : { html: paginaToken({ bien: `Guardado y comprobado${r.usuario ? ` (cuenta ${r.usuario})` : ""}. Ya se puede leer GitHub.` }) };
    },
  ],
  // ronda 5, mejora 5: modo sin internet (se guarda en datos/sin-internet, fuera de git)
  [/^\/sin-internet$/, "POST", async (_m, req) => {
    const activar = (await formulario(req)).activar === "si";
    modoSinInternet(activar);
    if (activar) writeFileSync("datos/sin-internet", "La app no llama a GitHub: enseña lo guardado.\n");
    else rmSync("datos/sin-internet", { force: true });
    return { redirigir: "/token" };
  }],
  [/^\/actualizar$/, "POST", (_m, req) => {
    vaciarCache();
    const de = req.headers.referer ? URL.parse(req.headers.referer) : null; // null: no viene o no se entiende
    return { redirigir: de?.host === req.headers.host ? enLaApp(de!.pathname) : "/" };
  }],
];

/** Una ruta de esta app. Con dos barras delante («//otra.com»), el navegador se iría a otra web. */
const enLaApp = (ruta: string) => `/${ruta.replace(/^\/+/, "")}`;

const TABLA_MAXIMA = 12_000_000; // un Excel de hasta 8 MB o una hoja pegada con miles de filas

const LISTA_LARGA = 2_000_000; // cientos de casillas o de direcciones, con su nombre cada una

class FormularioGrande extends Error {}

/** Lee un formulario enviado (application/x-www-form-urlencoded), con un límite de tamaño. */
function formulario(req: IncomingMessage, maximo = 100_000): Promise<Record<string, string>> {
  return new Promise((ok, mal) => {
    let cuerpo = "";
    let grande = false;
    req.setEncoding("utf-8");
    req.on("data", (c: string) => {
      // lo que sobra se lee y se tira: si se cortara la conexión, el navegador no enseñaría el motivo
      if (grande) return;
      cuerpo += c;
      if (cuerpo.length > maximo) {
        grande = true;
        cuerpo = "";
      }
    });
    req.on("end", () => (grande ? mal(new FormularioGrande("Formulario demasiado grande")) : ok(Object.fromEntries(new URLSearchParams(cuerpo)))));
    req.on("error", mal);
  });
}

/** Progreso en directo de una tarea (Server-Sent Events). */
function directo(id: string, res: ServerResponse) {
  const t = tarea(id);
  if (!t) return void res.writeHead(404).end();
  res.writeHead(200, { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache", Connection: "keep-alive" });
  const enviar = (evento: string, dato: string) => res.write(`event: ${evento}\ndata: ${dato.replace(/\n/g, " ")}\n\n`);
  if (t.estado !== "en-curso") return void (enviar("fin", t.estado), res.end());
  const linea = (l: string) => enviar("linea", l);
  const fin = (e: string) => {
    enviar("fin", e);
    res.end();
  };
  avisos.on(`linea:${id}`, linea);
  avisos.once(`fin:${id}`, fin);
  res.on("close", () => {
    avisos.off(`linea:${id}`, linea);
    avisos.off(`fin:${id}`, fin);
  });
}

function noEncontrado(): string {
  // con su cabecera, como las demás pantallas (y un h1, para quien navega con lector de pantalla)
  return pagina({
    titulo: "No encontrado",
    cuerpo: html`<div class="banda"><div class="encabezado"><div><h1>Esta página no existe</h1><p class="subtitulo">Puede que la web se haya quitado o que la dirección esté mal escrita.</p></div></div></div>
      <p><a class="boton boton-principal" href="/">Volver a Mis webs</a></p>`,
  });
}

/** El nombre de lo que se descarga: con tildes va en «filename*», que es como lo entienden los navegadores. */
export const adjunto = (nombre: string) => `attachment; filename="${nombre.normalize("NFD").replace(/[^\x20-\x7e]/g, "")}"; filename*=UTF-8''${encodeURIComponent(nombre)}`;

/** Lo que el navegador no debe dejar hacer con las pantallas: meterlas en otra web o ejecutar un script que no sea de la app. */
const PROTECCION = { "Content-Security-Policy": "script-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'", "X-Content-Type-Options": "nosniff" };

/** La pantalla de la que viene un clic, solo la ruta: nunca otra web. */
const deDonde = (r = "") => (URL.canParse(r) ? new URL(r).pathname.replace(/^\/+/, "/") + new URL(r).search : "/");

export function crearServidor() {
  return createServer(async (req, res) => {
    try {
      // La app solo tiene un nombre: este ordenador. Una web puede apuntar su propio nombre a 127.0.0.1 y leerla
      // («DNS rebinding»), pero entonces la petición llega con el nombre de esa web y aquí se queda.
      if (!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host ?? "")) return void res.writeHead(403).end();
      for (const [k, v] of Object.entries(PROTECCION)) res.setHeader(k, v);
      const url = new URL(`http://localhost${enLaApp(req.url ?? "/")}`);
      // Un botón de la app solo vale pulsado desde la app: otra página abierta en el navegador no puede mandarle nada
      if (req.method === "POST" && req.headers.origin && req.headers.origin !== `http://${req.headers.host}`) return void res.writeHead(403).end();
      // Mientras alguien hace la prueba con usuarios, sus clics no proponen ni apuntan nada de verdad
      if (req.method === "POST" && !valeEnPrueba(url.pathname) && pruebaEnMarcha()) return void res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(paginaBloqueada(deDonde(req.headers.referer)));
      const est = url.pathname.match(/^\/estatico\/((?:fuentes\/)?[\w-]+\.(css|js|woff2|svg))$/);
      if (est) {
        // pulido 12-12: antes, un archivo que no existe tiraba la app entera (fallaba tras escribir la cabecera)
        if (!existsSync(join(ESTATICO, est[1]))) return void res.writeHead(404).end();
        res.writeHead(200, { "Content-Type": TIPOS[est[2]], "Cache-Control": est[2] === "woff2" ? "max-age=31536000" : "no-cache" });
        return void res.end(readFileSync(join(ESTATICO, est[1])));
      }
      // «/web/victorcorts/» es lo mismo que «/web/victorcorts»: se quita la barra del final
      if (url.pathname.length > 1 && url.pathname.endsWith("/")) return void res.writeHead(301, { Location: enLaApp(url.pathname.replace(/\/+$/, "")) + url.search }).end();
      const sse = url.pathname.match(/^\/tarea\/([\w-]+)\/directo$/);
      if (sse) return directo(sse[1], res);
      for (const [re, metodo, f] of RUTAS) {
        const m = url.pathname.match(re);
        if (!m || req.method !== metodo) continue;
        const r = await f(m, req, url);
        if (!r) break;
        if (r.redirigir) return void res.writeHead(303, { Location: r.redirigir }).end();
        if (r.pdf) return void res.writeHead(200, { "Content-Type": "application/pdf", "Content-Disposition": adjunto(r.pdf.nombre), "Cache-Control": "no-store" }).end(r.pdf.datos);
        const bajar = r.xlsx ?? r.texto;
        if (bajar) return void res.writeHead(200, { "Content-Type": r.xlsx ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" : "application/octet-stream", "Content-Disposition": adjunto(bajar.nombre), "Cache-Control": "no-store" }).end(bajar.datos);
        if (r.png) return void res.writeHead(200, { "Content-Type": "image/png", "Cache-Control": "max-age=86400" }).end(r.png);
        if (r.jpg) return void res.writeHead(200, { "Content-Type": "image/jpeg", "Cache-Control": "no-cache" }).end(r.jpg);
        if (r.json !== undefined) return void res.writeHead(r.estado ?? 200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }).end(JSON.stringify(r.json));
        res.writeHead(r.estado ?? 200, { "Content-Type": "text/html; charset=utf-8" });
        return void res.end(r.html?.replace("<!--edad-->", (codigoCambiado() ? lineaReiniciar() : "") + (modoSinInternet() ? lineaSinInternet() : lineaEdad(edadDeLoServido(), falloDeGitHub() && explicarErrorGitHub(falloDeGitHub(), "")))));
      }
      res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" }).end(noEncontrado());
    } catch (e: any) {
      if (e instanceof FormularioGrande) return void res.writeHead(413, { "Content-Type": "text/html; charset=utf-8" }).end(pagina({ titulo: "Demasiado grande", cuerpo: fallo("Es demasiado grande", "La app no admite un archivo o un texto de ese tamaño. No se ha cambiado nada.", ["/", "Volver a Mis webs"]) }));
      console.error(e);
      if (res.headersSent) return void res.end(); // ya se había empezado a responder: se corta, pero la app sigue viva
      res.writeHead(500, { "Content-Type": "text/html; charset=utf-8" }).end(pagina({ titulo: "Error", cuerpo: fallo("Algo ha fallado", "La pantalla no se ha podido abrir. Tus webs no se han tocado.", ["/", "Volver a Mis webs"], e?.stack ?? String(e)) }));
    }
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  // Si ya hay otra copia de la app abierta, se usa el puerto siguiente en vez de fallar.
  const primero = Number(process.env.PUERTO ?? 4321);
  let puerto = primero;
  const servidor = crearServidor();
  servidor.on("error", (e: NodeJS.ErrnoException) => {
    if (e.code !== "EADDRINUSE" || puerto >= primero + 10) throw e;
    console.log(`El puerto ${puerto} ya está ocupado (seguramente, otra copia de la app abierta). Pruebo con el ${puerto + 1}.`);
    servidor.listen(++puerto, "127.0.0.1");
  });
  servidor.on("listening", () => {
    console.log(`Guardián · app en http://localhost:${puerto}`);
    // En Windows, «localhost» prueba antes por IPv6 (::1): si ahí no contesta nadie, cada conexión pierde 0,2 s.
    // Si el ordenador no tiene IPv6, no pasa nada: se queda solo con 127.0.0.1.
    crearServidor().on("error", () => {}).listen(puerto, "::1");
    // se va leyendo GitHub ya, para que la primera pantalla no tenga que esperarlo
    revisarSiToca();
    setInterval(revisarSiToca, 6 * 3_600_000).unref(); // la app se queda abierta días enteros
    void Promise.allSettled([...leerWebs().map((w) => estadoWeb(w)), problemasDeLaVigilancia()]);
  });
  encenderFotos();
  servidor.listen(puerto, "127.0.0.1");
}
