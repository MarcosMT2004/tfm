// Las direcciones de la app: qué función contesta a cada una. La tabla se lee de arriba abajo y vale la primera
// que encaja. Aquí no se dibuja ni se decide nada: cada pantalla está en su archivo de «paginas».
//
//   get("/probar", …)              la pantalla; `v` trae lo que va detrás de «?»
//   post("/probar", …)             un botón o un formulario; `v` trae lo que se ha enviado
//   getWeb / postWeb("/informe")   lo mismo para «/web/<una web>/informe»; `w` es esa web (si no existe, 404)
//
// En la dirección, «:algo» es un trozo que cambia y llega en `p.algo`. Una función contesta con la página (un texto)
// o con uno de los casos de `Respuesta`. Si no devuelve nada, sale «Esta página no existe».
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import type { IncomingMessage } from "node:http";
import { aprender } from "../cliente-torpe/aprendido.js";
import { cambiarCallado } from "../revision/guardar.js";
import { aceptar, quitarAceptado } from "./aceptados.js";
import { estadoWeb, novedades } from "./estado.js";
import { borrarRamasViejas, guardarToken, imagenDelArtefacto, modoSinInternet, vaciarCache } from "./github.js";
import { empaquetarDatos } from "./llevar-datos.js";
import { archivoMiniatura } from "./miniatura.js";
import { buscarWeb, leerWebs, type Web } from "./registro.js";
import { repasar } from "./repasar.js";
import { tarea, type Tarea } from "./tareas.js";
import { marcar } from "./uso-real.js";
import { fallo, pagina } from "./vista.js";
import { guardarAjustes } from "./paginas/ajustes.js";
import { anadir, anadirVarias, formularioAnadir, listaDeRepositorios, paginaTarea, resultadoDe } from "./paginas/anadir.js";
import { empezarDeNuevo, hojaAntes, paginaAntes, pdfAntes } from "./paginas/antes-despues.js";
import { paginaAviso, proponerAviso } from "./paginas/aviso.js";
import { bandeja } from "./paginas/bandeja.js";
import { paginaBuscar, proponerCambio } from "./paginas/buscar.js";
import { aprobarCambio, deshacerWeb, proponerArreglo } from "./paginas/cambio.js";
import { impreso, paginaCarta, pdfCarta } from "./paginas/carta.js";
import { cifras } from "./paginas/cifras.js";
import { corregirCambio } from "./paginas/corregir.js";
import { anadirCliente, cambiarCliente, paginaClientes } from "./paginas/clientes.js";
import { comoFunciona } from "./paginas/como.js";
import { fotoDemo, guardarDemo, paginaDemo, vistaDemo } from "./paginas/demo.js";
import { errorEntrega, guiaEntrega, marcarEntrega, paginaEntrega, prepararEntrega } from "./paginas/entregar.js";
import { archivoExamen, examinar, paginaComparar, paginaExamen, paginaExaminar, pdfComparar, quitarExamen } from "./paginas/examinar.js";
import { paginaExcel, plantillaExcel, proponerExcel } from "./paginas/excel.js";
import { informeWeb, proponerArregloCss } from "./paginas/fallos.js";
import { aligerarFotos, fotoAligerada, fotoSinUsar, paginaFotos, proponerBorrarFotos, proponerFotos } from "./paginas/fotos.js";
import { actualizarGuardianes, instalarWeb, proponerGuardian } from "./paginas/guardian.js";
import { portadaHerramientas } from "./paginas/herramientas.js";
import { correoWeb, historialWeb } from "./paginas/historial.js";
import { informeMensualPdf, mensualWeb } from "./paginas/informe-mes.js";
import { archivoLegal, paginaLegal, vistaLegal } from "./paginas/legal.js";
import { archivoMaqueta, borrarMaqueta, convertirMaqueta, fotoMaqueta, guardarFoto, imagenMaqueta, paginaMaqueta, vistaMaqueta } from "./paginas/maqueta.js";
import { anadirMaterial, cambiarMaterial, paginaMaterial } from "./paginas/material.js";
import { archivoMudanza, mudar, paginaMudanza, paginaMudanzaDe, proponerMudanza } from "./paginas/mudanza.js";
import { paginaNueva, pdfNueva, vistaNueva } from "./paginas/nueva.js";
import { paginaPanelHecho, paginaPonerPanel, ponerPanelTarea, portadaDelPanel } from "./paginas/poner-panel.js";
import { paginaPresupuesto, pdfPresupuesto, vistaPresupuesto } from "./paginas/presupuesto.js";
import { formularioProbar, probar } from "./paginas/probar.js";
import { aceptarUna, aceptarVarias, descartarUna, paginaPropuesta, paginaPropuestas } from "./paginas/propuesta.js";
import { proponerReglas, reglasWeb } from "./paginas/reglas.js";
import { paginaResenas, pdfResenas, vistaResenas } from "./paginas/resenas.js";
import { resumenWeb } from "./paginas/resumen.js";
import { informeParaObsidian, lanzarRevision, paginaRevision } from "./paginas/revision.js";
import { paginaTiempo, proponerRecuperar } from "./paginas/tiempo.js";
import { paginaToken, traerDatos } from "./paginas/token.js";
import { misWebs } from "./paginas/webs.js";

const usuarios = existsSync("src/usuarios/prueba.ts") ? await import("./paginas/usuarios.js") : undefined;

/** Un archivo para descargar. El tipo se sabe por el nombre. */
export interface Archivo {
  datos: Buffer;
  nombre: string;
}
export type Respuesta = string | { html?: string; estado?: number } | { redirigir: string } | { archivo: Archivo } | { png: Buffer } | { jpg: Buffer } | { json: unknown; estado?: number } | undefined;

type Valores = Record<string, string>;
interface Peticion {
  p: Valores; // los trozos «:algo» de la dirección
  v: Valores; // lo que va detrás de «?» o lo enviado en el formulario
  url: URL;
  req: IncomingMessage;
}
type Contestar<P> = (peticion: P) => Respuesta | Promise<Respuesta>;
export interface Ruta {
  metodo: "GET" | "POST";
  patron: RegExp;
  maximo: number; // letras que admite el formulario
  contestar: Contestar<Peticion>;
}

/** Cómo es cada trozo «:algo». Los que no están aquí son letras, números y guiones. */
const TROZOS: Record<string, string> = {
  n: "\\d+",
  host: "[\\w.-]+", // el nombre de una web: «ejemplo.es»
  persona: "P\\d+",
  huella: "[0-9a-f]{16}",
  cual: "antes|despues",
  hecho: "aceptar|descartar",
  material: "cosa|pedido|quitar",
  cliente: "fase|hecho|siguiente|trato|pago/\\d|cobrar/\\d|cuotas|cuotas-no|fijo|quitar",
};
const patronDe = (ruta: string) => new RegExp(`^${ruta.replaceAll(".", "\\.").replace(/:(\w+)/g, (_, nombre) => `(?<${nombre}>${TROZOS[nombre] ?? "[\\w-]+"})`)}$`);

const NORMAL = 100_000; // de sobra para un formulario
const LISTA_LARGA = 2_000_000; // cientos de casillas o de direcciones, con su nombre cada una
const TABLA_MAXIMA = 12_000_000; // un Excel de hasta 8 MB o una hoja pegada con miles de filas
const FOTO_MAXIMA = 8_000_000;
const MIS_DATOS = 90_000_000;

const get = (ruta: string, contestar: Contestar<Peticion>): Ruta => ({ metodo: "GET", patron: patronDe(ruta), maximo: 0, contestar });
const post = (ruta: string, contestar: Contestar<Peticion>, maximo = NORMAL): Ruta => ({ metodo: "POST", patron: patronDe(ruta), maximo, contestar });
const conWeb = (contestar: Contestar<Peticion & { w: Web }>): Contestar<Peticion> => (x) => {
  const w = buscarWeb(x.p.web);
  return w && contestar({ ...x, w });
};
const getWeb = (ruta: string, contestar: Contestar<Peticion & { w: Web }>) => get(`/web/:web${ruta}`, conWeb(contestar));
const postWeb = (ruta: string, contestar: Contestar<Peticion & { w: Web }>) => post(`/web/:web${ruta}`, conWeb(contestar));

/** Si la tarea ha empezado, a ver cómo va; si no, la misma pantalla con lo que falta. */
const aLaTarea = (r: { tarea?: Tarea; error?: string }, otraVez: (error: string) => string): Respuesta => (r.tarea ? { redirigir: `/tarea/${r.tarea.id}` } : { estado: 400, html: otraVez(r.error!) });
const descargar = (archivo: Archivo | undefined): Respuesta => archivo && { archivo };
const foto = (jpg: Buffer | undefined): Respuesta => jpg && { jpg };
const noSePuede = (titulo: string, ...que: Parameters<typeof fallo>) => ({ estado: 400, html: pagina({ titulo, cuerpo: fallo(...que) }) });

/** Una ruta de esta app. Con dos barras delante («//otra.com»), el navegador se iría a otra web. */
export const enLaApp = (ruta: string) => `/${ruta.replace(/^\/+/, "")}`;
/** A dónde volver tras un botón: solo pantallas de la app (nunca una dirección de fuera). */
const volverA = (v: string | undefined, web: string) => (v && /^\/(web\/[\w-]+(\/[\w-]+)?(\?[\w=&-]*)?)?$/.test(v) ? v : `/web/${web}`);

export const RUTAS: Ruta[] = [
  get("/", () => misWebs()),
  get("/pendiente", () => bandeja()),
  get("/cifras", () => cifras()),
  get("/como-funciona", () => comoFunciona()),
  // mejora 7: lo que la pantalla pregunta sola cada minuto (frenados y si ha llegado algo nuevo)
  get("/novedades", async () => ({ json: novedades(await Promise.all(leerWebs().filter((w) => w.repo).map((w) => estadoWeb(w)))) })),

  // ── Una web ──
  getWeb("", ({ w }) => resumenWeb(w)),
  getWeb("/informe", ({ w }) => (w.resultados ? informeWeb(w) : undefined)),
  getWeb("/reglas", ({ w }) => (w.copia || w.resultados ? reglasWeb(w) : undefined)),
  postWeb("/reglas", ({ w, v }) => (w.copia || w.resultados ? proponerReglas(w, Object.keys(v).filter((k) => /^r\d+$/.test(k)).map((k) => v[k])) : undefined)),
  get("/web/:web/reglas-rapidas", ({ p }) => ({ redirigir: `/web/${p.web}/reglas` })), // su dirección de antes
  getWeb("/historial", ({ w, v }) => historialWeb(w, v.ver, v.cambio)),
  getWeb("/instalar", ({ w }) => (w.resultados ? instalarWeb(w) : undefined)),
  postWeb("/ajustes", ({ w, v }) => guardarAjustes(w, v)),
  postWeb("/guardian", ({ w }) => proponerGuardian(w)),
  postWeb("/arreglo-css", ({ w }) => (w.resultados ? proponerArregloCss(w) : undefined)),
  postWeb("/repasar", ({ w }) => aLaTarea(repasar(w), (error) => noSePuede("Repasar", "No se puede repasar", error, [`/web/${w.id}`, "Volver"]).html)),
  // ronda 6, mejora 4: el informe del mes en PDF, con la marca de quien lleva la web (la misma que manda el flujo del día 1)
  getWeb("/mensual", ({ w, v }) => mensualWeb(w, v.mes)),
  getWeb("/mensual.pdf", async ({ w, v }) => descargar(await informeMensualPdf(w, v.mes))),
  // la foto de la portada (miniatura.ts): solo la que ya esté hecha
  getWeb("/portada.jpg", ({ w }) => (existsSync(archivoMiniatura(w.id)) ? { jpg: readFileSync(archivoMiniatura(w.id)) } : undefined)),
  postWeb("/ramas", async ({ w, req }) => {
    if (!w.repo) return undefined;
    try {
      await borrarRamasViejas(w.repo);
      // se vuelve a la pantalla desde la que se pulsó
      return { redirigir: req.headers.referer?.endsWith("/pendiente") ? "/pendiente" : `/web/${w.id}` };
    } catch (e: any) {
      return noSePuede("No se pudieron borrar", "GitHub no deja borrar las ramas", "La clave necesita permiso de escritura en «Contents».", ["/token", "Revisar el token"], e.message);
    }
  }),

  // ── Lo que ha preparado la app: verlo y aceptarlo sin entrar en GitHub ──
  get("/propuestas", () => paginaPropuestas()),
  post("/propuestas/aceptar", ({ v }) => aceptarVarias(v)),
  get("/propuestas/aceptar", () => ({ redirigir: "/propuestas" })), // al recargar después de aceptar
  getWeb("/propuesta/:n", ({ w, p }) => paginaPropuesta(w, Number(p.n))),
  postWeb("/propuesta/:n/aceptar", ({ w, p, v }) => aceptarUna(w, Number(p.n), v.sha ?? "")),
  postWeb("/propuesta/:n/descartar", ({ w, p }) => descartarUna(w, Number(p.n))),
  get("/web/:web/propuesta/:n/:hecho", ({ p }) => ({ redirigir: `/web/${p.web}/propuesta/${p.n}` })), // lo mismo
  post("/guardian/actualizar", () => actualizarGuardianes()),

  // ── Un cambio del cliente ──
  // vista previa (segunda tanda, mejora 1): las imágenes que dejó el Guardián en GitHub
  getWeb("/imagen/:n/:imagen.png", async ({ w, p }) => {
    const png = w.repo ? await imagenDelArtefacto(w.repo, Number(p.n), `${p.imagen}.png`).catch(() => undefined) : undefined;
    return png && { png };
  }),
  getWeb("/correo/:n", ({ w, p }) => correoWeb(w, Number(p.n))),
  postWeb("/aprobar/:n", ({ w, p }) => aprobarCambio(w, Number(p.n))), // ronda 6, mejora 5
  postWeb("/arreglar/:n", ({ w, p }) => proponerArreglo(w, Number(p.n))),
  getWeb("/corregir/:n", ({ w, p }) => corregirCambio(w, Number(p.n))),
  postWeb("/corregir/:n", ({ w, p, v }) => corregirCambio(w, Number(p.n), v)),
  getWeb("/deshacer", ({ w }) => (w.repo ? deshacerWeb(w) : undefined)),
  postWeb("/deshacer", ({ w, v }) => (w.repo ? deshacerWeb(w, v.hasta ?? "") : undefined)),
  // ronda 6, mejora 3: «Está bien así» y «Volver a avisar» (solo avisos leves; vuelve a la pantalla de antes)
  postWeb("/aceptar", ({ w, v }) => {
    if (!v.donde || !v.que) return noSePuede("Aviso no válido", "No se ha apuntado nada", "Falta el aviso que quieres dar por bueno.", [`/web/${w.id}`, "Volver"]);
    aceptar(w.id, { grave: false, donde: v.donde, que: v.que });
    return { redirigir: volverA(v.volver, w.id) };
  }),
  postWeb("/volver-a-avisar", ({ w, v }) => {
    if (v.firma) quitarAceptado(w.id, v.firma);
    return { redirigir: volverA(v.volver, w.id) };
  }),
  postWeb("/aprender/:n", async ({ w, p }) => {
    const r = (await estadoWeb(w)).pasos.find((x) => x.id === Number(p.n))?.resultado;
    return r && { redirigir: `/probar?aprendido=${aprender({ ...r, web: r.web || w.nombre })}` };
  }),
  postWeb("/veredicto/:n", async ({ w, p, v }) => {
    // solo «si» o «no»: un envío vacío o raro no debe contar como falsa alarma en las cifras del TFM
    if (v.acierto !== "si" && v.acierto !== "no") return noSePuede("Respuesta no válida", "No se ha apuntado nada", "Elige «Sí, era un fallo» o «No era un fallo».", [`/web/${w.id}/historial?cambio=${p.n}`, "Volver al cambio"]);
    // solo cambios que están en el historial de esa web y que el Guardián frenó o avisó (los que cuentan)
    const paso = (await estadoWeb(w)).pasos.find((x) => x.id === Number(p.n));
    if (!paso || !["frenado", "publicado-con-avisos"].includes(paso.estado)) return { ...noSePuede("Cambio no encontrado", "No se ha apuntado nada", "Ese cambio no está en el historial de esta web (o el Guardián no lo frenó ni avisó).", [`/web/${w.id}/historial`, "Volver al historial"]), estado: 404 };
    marcar({ web: w.id, paso: Number(p.n), acierto: v.acierto === "si" });
    return { redirigir: `/web/${w.id}/historial?cambio=${p.n}` };
  }),

  // ── Añadir una web y probar un cambio ──
  get("/anadir", ({ v }) => formularioAnadir(undefined, v)),
  post("/anadir", ({ v }) => aLaTarea(anadir(v), (error) => formularioAnadir(error, v))),
  get("/anadir/repositorios", () => listaDeRepositorios()), // un trozo de pantalla: app.js lo pone en su sitio
  post("/anadir/varias", ({ v }) => aLaTarea(anadirVarias(v), (error) => formularioAnadir(error))),
  get("/probar", ({ v }) => formularioProbar(v.web, undefined, {}, v.aprendido)),
  post("/probar", ({ v }) => aLaTarea(probar(v), (error) => formularioProbar(v.web, error, v))),
  get("/tarea/:id", ({ p }) => paginaTarea(p.id)),
  post("/aprender", ({ v }) => {
    const t = tarea(v.tarea ?? "");
    const r = t && resultadoDe(t);
    return r && { redirigir: `/probar?web=${encodeURIComponent(t.webId.replace(/^probar-/, ""))}&aprendido=${aprender(r)}` };
  }),

  // ── Herramientas: conseguir un cliente ──
  get("/herramientas", () => portadaHerramientas()),
  get("/herramientas/examen", () => paginaExaminar()),
  post("/herramientas/examen", ({ v }) => aLaTarea(examinar(v), (error) => paginaExaminar(error, v))),
  get("/herramientas/examen/:host", ({ p }) => paginaExamen(p.host)),
  post("/herramientas/examen/:host/quitar", ({ p }) => {
    quitarExamen(p.host);
    return { redirigir: "/herramientas/examen" };
  }),
  get("/herramientas/examen/:host/examen.pdf", ({ p }) => {
    const datos = archivoExamen(p.host, "examen.pdf");
    return datos && { archivo: { datos, nombre: `examen-${p.host}.pdf` } };
  }),
  get("/herramientas/examen/:host/movil.jpg", ({ p }) => foto(archivoExamen(p.host, "movil.jpg"))),
  // «Antes y después»: la hoja para el cliente cuando ya se ha arreglado su web (ronda 17)
  get("/herramientas/examen/:host/antes", ({ p, v }) => paginaAntes(p.host, v)),
  get("/herramientas/examen/:host/antes/vista", ({ p, v }) => hojaAntes(p.host, v)),
  get("/herramientas/examen/:host/antes/antes-y-despues.pdf", async ({ p, v }) => descargar(await pdfAntes(p.host, v))),
  post("/herramientas/examen/:host/antes/empezar", ({ p }) => {
    empezarDeNuevo(p.host);
    return { redirigir: `/herramientas/examen/${p.host}` };
  }),
  get("/herramientas/comparar", ({ url }) => paginaComparar(url.searchParams.getAll("web"))),
  get("/herramientas/comparar/comparacion.pdf", async ({ url }) => descargar(await pdfComparar(url))),
  get("/herramientas/presupuesto/:host", ({ p, v }) => paginaPresupuesto(p.host, v.cliente ?? "")),
  get("/herramientas/presupuesto/:host/vista", ({ p, v }) => vistaPresupuesto({ ...v, web: p.host })),
  post("/herramientas/presupuesto/:host/presupuesto.pdf", async ({ p, v }) => descargar(await pdfPresupuesto({ ...v, web: p.host }))),
  get("/herramientas/nueva", ({ v }) => paginaNueva(v.cliente ?? "", v.hoja ?? "")),
  get("/herramientas/nueva/vista", ({ v }) => vistaNueva(v)),
  post("/herramientas/nueva/presupuesto.pdf", async ({ v }) => descargar(await pdfNueva(v))),
  // «Así quedaría tu web»: las fotos llegan ya reducidas por el navegador, de una en una
  get("/herramientas/maqueta", ({ v }) => paginaMaqueta(v)),
  get("/herramientas/maqueta/vista", ({ v }) => vistaMaqueta(v)),
  post("/herramientas/maqueta/foto", ({ v }) => {
    const json = guardarFoto(v);
    return json ? { json } : { estado: 400, json: { error: "No es una foto" } };
  }, FOTO_MAXIMA),
  get("/herramientas/maqueta/foto/:huella.jpg", ({ p }) => foto(fotoMaqueta(p.huella))),
  post("/herramientas/maqueta/archivo", ({ v }) => descargar(archivoMaqueta(v))),
  post("/herramientas/maqueta/imagen", async ({ v }) => descargar(await imagenMaqueta(v))),
  post("/herramientas/maqueta/convertir", ({ v }) => convertirMaqueta(v)),
  post("/herramientas/maqueta/:id/borrar", ({ p }) => ({ redirigir: borrarMaqueta(p.id) })),
  get("/herramientas/demo", ({ v }) => paginaDemo(undefined, undefined, v.prueba)),
  post("/herramientas/demo", ({ v }) => aLaTarea(guardarDemo(v), (error) => paginaDemo(error, v))),
  get("/herramientas/demo/vista", ({ v }) => vistaDemo(v)),
  get("/herramientas/demo/img/:imagen.jpg", ({ p }) => foto(fotoDemo(`${p.imagen}.jpg`))),
  get("/herramientas/clientes", () => paginaClientes()),
  post("/herramientas/clientes", ({ v }) => ({ redirigir: anadirCliente(v) })),
  post("/herramientas/clientes/:id/:cliente", ({ p, v, url }) => ({ redirigir: cambiarCliente(p.id, p.cliente, v, url.searchParams.get("desde") ?? "") })),

  // ── Herramientas: hacerle la web y entregarla ──
  get("/herramientas/material", ({ v }) => paginaMaterial(v.cliente ?? "")),
  post("/herramientas/material", ({ v }) => ({ redirigir: anadirMaterial(v) })),
  post("/herramientas/material/:id/:material", ({ p, v }) => ({ redirigir: cambiarMaterial(p.id, p.material, v) })),
  get("/herramientas/panel", () => paginaPonerPanel()),
  post("/herramientas/panel", ({ v }) => aLaTarea(ponerPanelTarea(v), (error) => paginaPonerPanel(error, v))),
  get("/herramientas/panel/:id", ({ p }) => paginaPanelHecho(p.id)),
  get("/herramientas/panel/:id/portada.jpg", ({ p }) => foto(portadaDelPanel(p.id))),
  get("/herramientas/legal", ({ v }) => paginaLegal(v.web)),
  get("/herramientas/legal/vista", ({ v }) => vistaLegal(v)),
  post("/herramientas/legal/archivo", ({ v }) => descargar(archivoLegal(v))),
  get("/herramientas/mudanza", () => paginaMudanza()),
  post("/herramientas/mudanza", ({ v }) => aLaTarea(mudar(v), (error) => paginaMudanza(error, v))),
  get("/herramientas/mudanza/:host", ({ p }) => paginaMudanzaDe(p.host)),
  post("/herramientas/mudanza/:host/archivo", ({ v }) => descargar(archivoMudanza(v)), LISTA_LARGA),
  post("/herramientas/mudanza/:host/proponer", ({ p, v }) => proponerMudanza(p.host, v), LISTA_LARGA),
  get("/herramientas/entrega", ({ v }) => paginaEntrega(v.web)),
  post("/herramientas/entrega", async ({ v }) => aLaTarea(await prepararEntrega(v), errorEntrega)),
  post("/herramientas/entrega/:id/marcar", ({ p, v }) => {
    marcarEntrega(p.id, v.que ?? "");
    return { redirigir: `/herramientas/entrega?web=${p.id}` };
  }),
  get("/herramientas/entrega/:id/guia.pdf", ({ p }) => descargar(guiaEntrega(p.id))),
  get("/herramientas/resenas", ({ v }) => paginaResenas(v)),
  get("/herramientas/resenas/vista", ({ v }) => vistaResenas(v)),
  post("/herramientas/resenas/cartel.pdf", ({ v }) => pdfResenas(v)),

  // ── Herramientas: cada día, con las webs que ya lleva ──
  get("/herramientas/aviso", ({ v }) => paginaAviso(v.web)),
  post("/herramientas/aviso", ({ v }) => proponerAviso(v)),
  get("/herramientas/tiempo", ({ v }) => paginaTiempo(v.web, v.version)),
  post("/herramientas/tiempo", ({ v }) => proponerRecuperar(v), LISTA_LARGA),
  get("/herramientas/buscar", ({ v }) => paginaBuscar(v)),
  post("/herramientas/buscar", ({ v }) => proponerCambio(v), LISTA_LARGA),
  get("/herramientas/excel", ({ v }) => paginaExcel({ web: v.web ?? "", destino: v.destino ?? "" })),
  post("/herramientas/excel", ({ v }) => paginaExcel(v), TABLA_MAXIMA),
  post("/herramientas/excel/proponer", ({ v }) => proponerExcel(v), TABLA_MAXIMA),
  get("/herramientas/excel/hoja.xlsx", async ({ v }) => descargar(await plantillaExcel(v.web ?? "", v.destino ?? "", v.llena === "si"))),
  get("/herramientas/carta", ({ v }) => paginaCarta(v)),
  get("/herramientas/carta/vista", ({ v }) => impreso(v)),
  get("/herramientas/carta/carta.pdf", async ({ v }) => descargar(await pdfCarta(v))),
  get("/herramientas/fotos", ({ v }) => paginaFotos(v.web)),
  post("/herramientas/fotos", ({ v }) => {
    const t = aligerarFotos(v);
    return t && { redirigir: `/tarea/${t.id}` };
  }),
  post("/herramientas/fotos/proponer", ({ v }) => proponerFotos(v)),
  post("/herramientas/fotos/borrar", ({ v }) => proponerBorrarFotos(v)),
  get("/herramientas/fotos/:id/sin-usar/:n", ({ p }) => foto(fotoSinUsar(p.id, Number(p.n)))),
  get("/herramientas/fotos/:id/:cual/:n", ({ p }) => {
    const f = fotoAligerada(p.id, p.cual as "antes" | "despues", Number(p.n));
    return f && (f.png ? { png: f.datos } : { jpg: f.datos });
  }),
  get("/herramientas/revision", () => paginaRevision()),
  post("/herramientas/revision", () => ({ redirigir: `/tarea/${lanzarRevision().id}` })),
  get("/herramientas/revision/informe.md", () => descargar(informeParaObsidian())),
  post("/herramientas/revision/:web/callar", ({ p, v }) => {
    if (buscarWeb(p.web) && v.clave) cambiarCallado(p.web, v.clave);
    return { redirigir: "/herramientas/revision" };
  }),

  // ── La prueba con usuarios: solo en la copia que lleva su guion (la que se da a otra persona no lo lleva) ──
  ...(usuarios ? [
    get("/cifras/usuarios", () => usuarios.paginaUsuarios()),
    post("/cifras/usuarios", ({ v }) => {
      const a = usuarios.empezarPersona(v);
      return a ? { redirigir: a } : undefined;
    }),
    get("/cifras/usuarios/resultados.md", () => descargar(usuarios.tablasUsuarios())),
    get("/cifras/usuarios/:persona", ({ p }) => usuarios.paginaPersona(p.persona)),
    post("/cifras/usuarios/:persona", ({ p, v }) => {
      const a = usuarios.apuntarPersona(p.persona, v);
      return a ? { redirigir: a } : undefined;
    }),
    post("/cifras/usuarios/:persona/borrar", ({ p }) => ({ redirigir: usuarios.borrarPersona(p.persona) })),
  ] : []),

  // ── Ajustes ──
  get("/token", () => paginaToken()),
  post("/token", async ({ v }) => {
    const r = await guardarToken(v.token ?? "");
    if (r.error) return { estado: 400, html: paginaToken({ error: r.error }) };
    // la primera vez, sin webs: lo siguiente es añadir una, y su lista ya demuestra que la clave funciona
    return !leerWebs().length ? { redirigir: "/anadir" } : paginaToken({ bien: `Guardado y comprobado${r.usuario ? ` (cuenta ${r.usuario})` : ""}. Ya se puede leer GitHub.` });
  }),
  get("/datos/mis-datos.zip", () => descargar({ datos: empaquetarDatos(), nombre: `guardian-mis-datos-${new Date().toLocaleDateString("sv-SE")}.zip` })),
  post("/datos/traer", ({ v }) => traerDatos(v), MIS_DATOS),
  // ronda 5, mejora 5: modo sin internet (se guarda en datos/sin-internet, fuera de git)
  post("/sin-internet", ({ v }) => {
    const activar = v.activar === "si";
    modoSinInternet(activar);
    if (activar) writeFileSync("datos/sin-internet", "La app no llama a GitHub: enseña lo guardado.\n");
    else rmSync("datos/sin-internet", { force: true });
    return { redirigir: "/token" };
  }),
  post("/actualizar", ({ req }) => {
    vaciarCache();
    const de = req.headers.referer ? URL.parse(req.headers.referer) : null; // null: no viene o no se entiende
    return { redirigir: de?.host === req.headers.host ? enLaApp(de!.pathname) : "/" };
  }),
];
