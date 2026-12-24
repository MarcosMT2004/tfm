// El estado de una web en una frase, juntando lo que dice GitHub (¿está el Guardián?, ¿qué pasó con el
// último cambio?) y lo que dejó el Cliente Torpe (informe y reglas).
import { existsSync } from "node:fs";
import { join } from "node:path";
import { actualizacionesAbiertas, propuestaAbierta, propuestasDeLaApp, cabezaDeRama, conMemoria, correoAlCliente, ejecucionesDe, ErrorGitHub, EstadoRepo, estadoCorreo, estadoFlujo, estadoRepo, historial, leerArchivo, Paso, ramasViejas, token, SIN_CONEXION } from "./github.js";
import { cambioSinRevisar } from "./vigilante.js";
import { estadoPublicacion, mirarWebPublicada, ultimaFallida, type TipoPublicacion } from "./publicado.js";
import { avisoDirectos } from "./directos.js";
import { leerResumen } from "./explicar.js";
import { configDe, type Web } from "./registro.js";
import { apuntarTono, cuantos, haceCuanto, sinAyudas, type Tono } from "./vista.js";
import type { Resumen } from "../cliente-torpe/informe.js";
import { ARCHIVO_VERSION, huellaHerramienta, versionAlDia } from "./instalar.js";
import { leerRegresion } from "./repasar.js";
import { reglaPuesta, reglasMedidas } from "./reglas-elegidas.js";
import { fraseComparacion } from "../cliente-torpe/regresion.js";

// la huella de la herramienta de este ordenador se calcula una vez por arranque de la app
let huella: string | undefined;
const huellaLocal = () => (huella ??= huellaHerramienta());

export interface EstadoWeb {
  web: Web;
  repo?: EstadoRepo;
  pasos: Paso[];
  /** Qué falla al leer GitHub, en palabras normales (explicarErrorGitHub). */
  errorGitHub?: string;
  /** GitHub contesta 404: casi siempre, que el token no tiene marcado ese repositorio. Falta un paso, no hay nada roto. */
  sinPermiso?: boolean;
  /** El mismo error tal como lo da GitHub, para «Detalle técnico». */
  errorGitHubTecnico?: string;
  resumen?: Resumen;
  conReglas?: Resumen; // el Cliente Torpe repetido con el panel propuesto
  reglas: number;
  instalar: boolean;
  /** ¿La copia del Guardián de la web es la de este ordenador? (undefined si no tiene Guardián) */
  alDia?: boolean;
  /** La propuesta de actualización ya hecha y sin aceptar en GitHub: entonces lo que falta es aceptarla. */
  propuestaGuardian?: string;
  /** Lo que ha preparado la app y espera a que se acepte (sin la de actualizar el Guardián, que va aparte). */
  propuestas?: Awaited<ReturnType<typeof propuestasDeLaApp>>;
  /** Idea 4: cómo fue la publicación tras el último cambio publicado, y si la web en internet responde. */
  publicacion?: { tipo: TipoPublicacion; url?: string; web?: string; responde?: boolean; alDia?: boolean };
  /** Idea 5: cuántas reglas propuestas faltan en el panel de la web (leído de GitHub). */
  reglasSinPoner?: number;
  /** Ronda 5, mejora 10: ramas «guardian-…» de propuestas ya cerradas. */
  ramasViejas?: string[];
  /** Ronda 8: el panel publicó cambios sin pasar por el Guardián y la web aún no tiene la versión que los revisa. */
  sinRevisar?: string;
  /** ¿Le llegó al cliente el último correo que tenía que salir? (undefined: aún no ha hecho falta ninguno o no se sabe) */
  correo?: Awaited<ReturnType<typeof estadoCorreo>>;
  /** Pendientes que añaden otras comprobaciones (publicación fallida, más frágil…), para la bandeja. */
  pendientesExtra?: Omit<import("./bandeja.js").Pendiente, "web">[];
  frase: string;
  detalle: string;
  tono: Tono;
}

/** Los cambios del cliente (rama contenido) que el Guardián ya terminó de revisar. */
export const cambiosDelCliente = (pasos: Paso[]) => pasos.filter((p) => p.rama === "contenido" && !["en-curso", "sin-cambios", "agrupado"].includes(p.estado));

/**
 * El último cambio del cliente, si todavía cuenta: cuando deja la web como estaba (a mano o con «Deshacer»), el
 * Guardián no encuentra nada que publicar («sin-cambios») y lo que hubiera frenado o esperando ya no espera nada.
 * Lo que sí se publicó sigue en la web (también da «sin-cambios» al volver a revisarla), así que cuenta igual.
 */
export const loUltimo = (pasos: Paso[]): Paso | undefined => {
  const ultimo = cambiosDelCliente(pasos)[0];
  return ultimo && !ultimo.estado.startsWith("publicado") && comoEstaba(pasos) ? undefined : ultimo;
};
const comoEstaba = (pasos: Paso[]) => pasos.find((p) => p.rama === "contenido" && !["en-curso", "agrupado"].includes(p.estado))?.estado === "sin-cambios";

/** GitHub deja leer la web, pero no sus cambios (al token le falta «Actions» o hay un corte): no se sabe cómo está, que no es lo mismo que estar bien. */
export const sinHistorial = (e: Pick<EstadoWeb, "repo" | "errorGitHub" | "pasos">) => !!e.repo?.guardianInstalado && !!e.errorGitHub && !e.pasos.length;

/** El cliente ha guardado algo más y se está revisando: el visto bueno al cambio de antes ya no publicaría nada. */
export const revisandoOtro = (pasos: Paso[]) => pasos.find((p) => p.rama === "contenido")?.estado === "en-curso";

/** Cuántas veces se ha guardado algo desde el panel. Lo que sube Marcos a «contenido» no demuestra que el panel funcione. */
export const guardadosEnElPanel = (pasos: Paso[]) => cambiosDelCliente(pasos).filter((p) => p.titulo.endsWith("(via Pages CMS)")).length;

/**
 * Lo que la app mira sola cada minuto (mejora 7): cuántos cambios frenados hay sin arreglar y una «firma»
 * con el último paso de cada web. Si la firma cambia, ha llegado algo nuevo y la pantalla avisa.
 */
export function novedades(estados: Pick<EstadoWeb, "web" | "pasos">[]): { frenados: number; firma: string } {
  const frenados = estados.filter((e) => loUltimo(e.pasos)?.estado === "frenado").length;
  const firma = estados.map((e) => `${e.web.id}:${e.pasos[0]?.id ?? 0}:${e.pasos[0]?.estado ?? ""}`).join(",");
  return { frenados, firma };
}

/** Las webs cuyo último cambio está frenado: es lo primero que hay que mirar. */
export const frenadosAhora = (estados: EstadoWeb[]) =>
  estados.flatMap((e) => {
    const p = loUltimo(e.pasos);
    return p?.estado === "frenado" ? [{ e, p }] : [];
  });

/** Los últimos cambios de los clientes en todas las webs, del más nuevo al más viejo. */
export const cambiosRecientes = (estados: EstadoWeb[], cuantos: number) =>
  estados
    .flatMap((e) => cambiosDelCliente(e.pasos).map((p) => ({ e, p })))
    .sort((a, b) => b.p.fecha.localeCompare(a.p.fecha))
    .slice(0, cuantos);

export async function estadoWeb(web: Web, conHistorial = true): Promise<EstadoWeb> {
  const e: EstadoWeb = { web, pasos: [], reglas: 0, instalar: false, frase: "", detalle: "", tono: "neutro" };
  if (web.resultados) {
    e.resumen = leerResumen(web.resultados);
    if (existsSync(`${web.resultados}-con-reglas`)) e.conReglas = leerResumen(`${web.resultados}-con-reglas`);
    e.reglas = reglasMedidas(web).length;
    e.instalar = existsSync(join(web.resultados, "instalar"));
  }
  // las webs ajenas del experimento no tienen Guardián: no hace falta preguntar a GitHub
  if (web.repo && web.tipo !== "ajena") {
    try {
      e.repo = await estadoRepo(web.repo);
      if (conHistorial && e.repo.guardianInstalado) e.pasos = await historial(web.repo);
      e.correo = await correoAlCliente(e.pasos, (id) => estadoCorreo(web.repo!, id)).catch(() => undefined);
      if (e.repo.guardianInstalado) e.alDia = versionAlDia(e.repo.version ?? undefined, huellaLocal());
      // antes de decir «sin actualizar», se mira GitHub de verdad: la PR puede haberse aceptado hace un momento
      if (e.alDia === false) {
        // (como mucho dos veces por minuto, y por detrás salvo la primera: si no, cada pantalla esperaría)
        const fresca = await conMemoria(`version:${web.repo}`, 30, async () => (await leerArchivo(web.repo!, ARCHIVO_VERSION, "main", true)) ?? null).catch(() => null);
        if (fresca) {
          e.repo.version = JSON.parse(fresca);
          e.alDia = versionAlDia(e.repo.version ?? undefined, huellaLocal());
        }
      }
      if (conHistorial && e.alDia === false) e.propuestaGuardian = await propuestaAbierta(web.repo, "guardian-actualizar", huellaLocal()).catch(() => undefined);
      if (conHistorial && e.repo.guardianInstalado) e.publicacion = await publicacion(web, e);
      // ronda 8: ¿ha guardado el panel en «main», saltándose el Guardián?
      if (conHistorial && e.pasos.some((p) => p.directo)) {
        const flujo = await leerArchivo(web.repo, ".github/workflows/guardian.yml").catch(() => undefined);
        const directos = flujo === undefined ? undefined : avisoDirectos(e.pasos, flujo, { repo: web.repo }, new Date());
        if (directos) (e.pendientesExtra ??= []).push({ ...directos, enlace: directos.enlace || `/web/${web.id}#por-hacer` });
        if (directos?.urgencia === 1) e.sinRevisar = directos.que;
      }
      if (conHistorial) e.propuestas = (await propuestasDeLaApp(web.repo).catch(() => [])).filter((p) => p.rama !== "guardian-actualizar");
      if (conHistorial) e.ramasViejas = await ramasViejas(web.repo).catch(() => undefined);
      // ronda 6, mejora 6: actualizaciones de Dependabot que siguen abiertas (las que no se pudieron unir solas)
      if (conHistorial && e.repo.guardianInstalado) {
        const ups = await actualizacionesAbiertas(web.repo).catch(() => []);
        if (ups.length) (e.pendientesExtra ??= []).push({ urgencia: 3, que: ups.length === 1 ? `Hay una actualización de la web esperando: ${ups[0].titulo}` : `Hay ${ups.length} actualizaciones de la web esperando`, hacer: "Mira en la propuesta si «Revisar mi cambio» salió en verde y, si es así, acéptala", enlace: ups[0].url, fecha: ups[0].fecha });
      }
      // ronda 6, mejora 1: ¿hay un guardado del panel que el Guardián no ha revisado (o está apagado)?
      if (conHistorial && e.repo.guardianInstalado && e.repo.ramaContenido) {
        const [cabeza, flujo] = await Promise.all([cabezaDeRama(web.repo, "contenido"), estadoFlujo(web.repo, "guardian.yml").catch(() => undefined)]);
        const sin = cambioSinRevisar(cabeza, e.pasos, flujo?.estado, new Date());
        if (sin) (e.pendientesExtra ??= []).push({ urgencia: 1, que: sin.charAt(0).toUpperCase() + sin.slice(1), hacer: flujo?.estado.startsWith("disabled") ? "Actívalo en GitHub con «Enable workflow»" : "Mira en GitHub si el flujo falla o se han acabado los minutos", enlace: flujo?.url ?? `${e.repo.url}/actions`, fecha: cabeza?.fecha });
      }
      if (conHistorial && web.resultados) {
        const reglas = reglasMedidas(web);
        const panel = reglas.length ? await leerArchivo(web.repo, ".pages.yml").catch(() => undefined) : undefined;
        if (panel) e.reglasSinPoner = reglas.filter((r) => !reglaPuesta(panel, r)).length;
      }
    } catch (err: any) {
      e.errorGitHub = token() ? explicarErrorGitHub(err, web.repo) : "Sin conectar GitHub: solo se ven los datos locales";
      e.errorGitHubTecnico = String(err?.message ?? err);
      e.sinPermiso = err?.estado === 404;
    }
  }
  const pub = e.publicacion;
  if (pub?.tipo === "fallo" || pub?.tipo === "no-empezo")
    (e.pendientesExtra ??= []).push({ urgencia: 1, que: pub.tipo === "fallo" ? "La última publicación falló: el último cambio no está en internet" : "El último cambio pasó el Guardián, pero no ha empezado ninguna publicación", hacer: "Mira el registro de la publicación en GitHub y vuelve a lanzarla", enlace: pub.url ?? `https://github.com/${web.repo}/actions` });
  if (pub?.web && pub.responde === false) (e.pendientesExtra ??= []).push({ urgencia: 1, que: `La web no responde en ${pub.web}`, hacer: "Mira el alojamiento (Cloudflare, GitHub Pages…)", enlace: pub.web });
  // idea 3 (ronda 4): si al repasar un cambio de Marcos la web aguanta menos, va a «Pendiente»
  const reg = leerRegresion(web);
  if (reg?.rotasSinTocar?.length)
    (e.pendientesExtra ??= []).push({ urgencia: 1, que: "Tu último cambio de código rompe la web sin que el cliente toque nada", hacer: reg.rotasSinTocar[0].arreglo ? `Mira el arreglo: ${reg.rotasSinTocar[0].arreglo}` : "Mira qué se rompe y arréglalo en el código", enlace: `/web/${web.id}#tus-cambios`, fecha: reg.cuando });
  else if (reg?.nuevos.length)
    (e.pendientesExtra ??= []).push({ urgencia: 2, que: `Tu último cambio de código la hace más frágil: ${fraseComparacion(reg).replace(/^Desde el cambio, /, "")}`, hacer: "Mira qué campos y ajusta el CSS o el panel", enlace: `/web/${web.id}#tus-cambios`, fecha: reg.cuando });
  Object.assign(e, fraseDeLaWeb(e, conHistorial));
  if (conHistorial) apuntarTono(web.id, e.tono); // para el punto del menú lateral
  return e;
}

/** Pulido 12-12: el error de GitHub en palabras normales, con lo que se puede hacer. El técnico va aparte. */
export function explicarErrorGitHub(err: unknown, repo: string): string {
  const estado = err instanceof ErrorGitHub ? err.estado : undefined;
  if (estado === 0) return "Modo sin internet: se enseña lo último que se guardó";
  if (estado === 404) return `GitHub no encuentra «${repo}»: o el nombre está mal o la clave no tiene permiso para ver ese repositorio`;
  if (estado === 401) return "La clave de GitHub no vale (caducada o borrada): pon una nueva";
  const hasta = err instanceof ErrorGitHub ? err.hasta : undefined;
  if (hasta) return `GitHub no deja preguntar más por ahora: vuelve a las ${hasta.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}`;
  if (estado === 403 || estado === 429) return "GitHub no deja leer ahora (demasiadas peticiones seguidas o falta un permiso): prueba en unos minutos";
  if (estado && estado >= 500) return "GitHub está fallando ahora mismo: prueba en unos minutos";
  return "No hay conexión con GitHub: mira que haya internet";
}

/** Un error para enseñarlo en pantalla. Los que escribe la app ya se entienden; los de GitHub se explican. */
export const enClaro = (e: any, repo = ""): string =>
  e instanceof ErrorGitHub && (e.estado === SIN_CONEXION || [401, 403, 404, 429].includes(e.estado) || e.estado >= 500) ? explicarErrorGitHub(e, repo) : e?.message ?? String(e);

/**
 * Pulido 12-12: qué aviso de GitHub va arriba en «Mis webs». Antes, si fallaba una sola web, salía
 * «No se puede leer GitHub» para todas y se escondía el cambio frenado de las demás.
 */
export function avisoGitHub(estados: EstadoWeb[]): { tipo: "nada" | "sin-token" | "algunas" | "todas"; webs: EstadoWeb[] } {
  const conRepo = estados.filter((e) => e.web.tipo !== "ajena");
  const webs = conRepo.filter((e) => e.errorGitHub);
  if (!webs.length) return { tipo: "nada", webs };
  if (webs.some((e) => e.errorGitHub!.startsWith("Sin conectar"))) return { tipo: "sin-token", webs };
  return { tipo: webs.length === conRepo.length ? "todas" : "algunas", webs };
}

type Frase = Pick<EstadoWeb, "frase" | "detalle" | "tono">;
const ultimaFrase = new Map<string, Frase>();

/**
 * Cómo está la web, en una frase. Las pestañas que no leen el historial (para ir más rápido) enseñan la última
 * que se leyó: antes decían «Guardián activo» aunque el último cambio estuviera frenado.
 */
export function fraseDeLaWeb(e: EstadoWeb, conHistorial: boolean): Frase {
  if (!conHistorial && e.repo?.guardianInstalado) return ultimaFrase.get(e.web.id) ?? { frase: "Guardián instalado", detalle: "", tono: "neutro" };
  const f = frase(e);
  if (conHistorial) ultimaFrase.set(e.web.id, f);
  return f;
}

function frase(e: EstadoWeb): Frase {
  const torpe = e.resumen ? `El cliente podría romperla de ${cuantos(e.resumen.rompenRealistas, "forma", "formas")} desde el panel` : "Todavía no se ha probado";
  if (!e.repo && e.web.tipo === "ajena") return { frase: "Solo para pruebas", detalle: torpe, tono: "neutro" };
  if (e.sinPermiso) return { frase: "Sin conectar", detalle: "Falta darle permiso a la app en GitHub para ver aquí los cambios. A la web no le pasa nada por esto", tono: "neutro" };
  if (!e.repo) return { frase: e.errorGitHub ? "No se pudo leer GitHub" : "Sin repositorio", detalle: e.errorGitHub ? `${torpe}. ${e.errorGitHub}` : torpe, tono: "neutro" };
  if (!e.repo.guardianInstalado) return { frase: "Sin Guardián", detalle: e.resumen && e.reglas && e.reglasSinPoner === 0 ? `Su panel ya tiene las reglas. Sin ellas, el cliente podía romperla de ${e.resumen.rompenRealistas} formas` : torpe, tono: "neutro" };
  if (!e.repo.ramaContenido) return { frase: "Guardián a medias", detalle: "Falta un paso: lo que guarda el cliente se publica todavía sin revisar", tono: "aviso" };
  if (sinHistorial(e)) return { frase: "No se pudo leer el historial", detalle: e.errorGitHub!, tono: "neutro" };
  const cambios = cambiosDelCliente(e.pasos);
  const ultimo = loUltimo(e.pasos);
  const enCurso = e.pasos.find((p) => p.rama === "contenido" && p.estado === "en-curso");
  const panelEnMain = e.repo.ramaPrincipal !== "contenido";
  if (enCurso) return { frase: "Revisando un cambio ahora", detalle: "Suele tardar un minuto o dos; hasta 4 si hay algo que avisar", tono: "acento" };
  if (ultimo?.estado === "frenado") {
    const motivo = ultimo.resultado?.avisos.find((a) => a.grave);
    return { frase: "Último cambio frenado", detalle: motivo ? `${sinAyudas(motivo.donde)}: ${motivo.que}` : ultimo.titulo, tono: "mal" };
  }
  if (ultimo?.estado === "error") return { frase: "El Guardián falló al revisar", detalle: "El último cambio no se ha revisado ni publicado", tono: "mal" };
  // ronda 6, mejora 5: un cambio delicado que espera el visto bueno de Marcos
  if (ultimo?.estado === "esperando") return { frase: "Un cambio espera tu visto bueno", detalle: sinAyudas(ultimo.resultado?.delicados?.[0] ?? ultimo.titulo), tono: "acento" };
  if (e.sinRevisar && e.web.tipo !== "prueba") return { frase: "Se publicaron cambios sin revisar", detalle: `${e.sinRevisar}. Actualiza el Guardián para que también los mire`, tono: "mal" };
  // en una web de pruebas no hay cliente que proteger
  if (panelEnMain && e.web.tipo === "prueba") return { frase: "Web de pruebas", detalle: "Su panel guarda sin pasar por el Guardián. No hay ningún cliente detrás", tono: "neutro" };
  if (panelEnMain) return { frase: "Guardián instalado", detalle: "Falta un paso: lo que guarda el cliente se publica todavía sin revisar", tono: "aviso" };
  if (!ultimo && cambios[0] && !cambios[0].estado.startsWith("publicado")) return { frase: "Guardián activo", detalle: "El cliente dejó la web como estaba: no queda nada por arreglar", tono: "bien" };
  const publicado = cambios.find((p) => p.estado.startsWith("publicado"));
  return { frase: "Guardián activo", detalle: publicado ? `Último cambio publicado ${haceCuanto(publicado.fecha)}` : "Todavía no ha revisado ningún cambio del cliente", tono: "bien" };
}


/** Idea 4 (ronda 4): ¿llegó a internet el último cambio que pasó el Guardián? */
async function publicacion(web: Web, e: EstadoWeb): Promise<EstadoWeb["publicacion"]> {
  const repo = web.repo!;
  const flujo = (await leerArchivo(repo, ".github/workflows/guardian.yml").catch(() => undefined))?.match(/^\s*FLUJO_PUBLICAR:\s*"([^"]+)"/m)?.[1];
  const r: NonNullable<EstadoWeb["publicacion"]> = { tipo: "nada" };
  if (flujo) {
    const ejecuciones = await ejecucionesDe(repo, flujo).catch(() => []);
    Object.assign(r, estadoPublicacion(e.pasos, ejecuciones));
    // aunque el cambio no fuera del cliente: si lo último no se pudo publicar, internet sigue con lo de antes
    const mal = ultimaFallida(ejecuciones);
    if (mal && r.tipo !== "en-curso") Object.assign(r, { tipo: "fallo", url: mal.url });
  }
  const url = web.url ?? e.repo?.web;
  if (url) {
    // Si la web se publica tal cual desde la raíz del repositorio, su portada tiene que ser la de main. Si se
    // genera al publicar (la de Víctor), no: el index.html guardado en main puede ser viejo sin que pase nada.
    const cfg = configDe(web);
    const portada = cfg.salida === "." && !cfg.construir?.trim() ? await leerArchivo(repo, "index.html").catch(() => undefined) : undefined;
    const m = await conMemoria(`web:${url}`, 120, () => mirarWebPublicada(url, portada));
    Object.assign(r, { web: url, responde: m.responde, alDia: m.alDia });
  }
  return r;
}
