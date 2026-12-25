// El historial de una web: cada cambio que pasó por el Guardián, con lo que dejó GitHub Actions (aviso, capturas,
// arreglo y correo). Lo que ya no puede cambiar (una ejecución terminada, su aviso) se guarda en datos/cache/ para no
// pedirlo otra vez.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Arreglo, frasesDelArreglo } from "../guardian/arreglos.js";
import type { Resultado } from "../guardian/resultado.js";
import { avisoAResultado, avisoDelRegistro } from "./aviso.js";
import { esDirecto } from "./directos.js";
import { type ErrorExplicado, explicarError } from "./error-guardian.js";
import { CACHE_DIR, enDireccion, ErrorGitHub, olvidarTodo, pedir, pedirConCache } from "./github-conexion.js";
import { leerZip } from "./zip.js";

/** Un cambio que pasó por el Guardián, tal como lo enseña el historial. */
export interface Paso {
  id: number;
  url: string;
  fecha: string;
  rama: string;
  titulo: string; // mensaje del commit («Update datos/fotografia.json (via Pages CMS)»)
  autor: string;
  estado: "en-curso" | "publicado" | "publicado-con-avisos" | "frenado" | "sin-cambios" | "sincronizado" | "agrupado" | "error" | "esperando" | "sin-revisar";
  resultado?: Resultado;
  /** Por qué no hay aviso: GitHub falló al leerlo (se reintenta) o ya no está (borrado a los 90 días o Guardián antiguo). */
  sinAviso?: "error" | "no-guardado";
  /** Si la ejecución falló: qué paso y qué hacer, en palabras normales (ronda 5, mejora 7). */
  error?: ErrorExplicado;
  segundos?: number;
  /** El cambio revisado (ronda 6, mejora 1: saber si un guardado del panel se ha quedado sin revisar). */
  sha?: string;
  /** Ronda 8: el panel lo guardó directamente en «main». `revisado`: el Guardián lo miró igual (versión nueva del flujo). */
  directo?: { revisado: boolean };
}

/** Las últimas ejecuciones del Guardián en un repositorio. Las terminadas se completan con su aviso. */
export async function historial(repo: string, cuantas = 25): Promise<Paso[]> {
  const datos = await pedirConCache(`/repos/${repo}/actions/workflows/guardian.yml/runs?per_page=${cuantas}`, 30);
  return Promise.all((datos.workflow_runs as any[]).map((run) => paso(repo, run)));
}

const fallosRecientes = new Map<number, { cuando: number; extra: Partial<Paso> }>(); // y lo que se pudo saber sin el aviso

/** El botón «Actualizar»: se olvida todo lo leído y se vuelve a intentar también lo que falló. */
export function vaciarCache() {
  olvidarTodo();
  fallosRecientes.clear();
}

/** Lo guardado de una ejecución. Si el archivo se quedó a medias (un apagón), como si no estuviera: se vuelve a leer. */
function leerGuardado(archivo: string): any {
  try {
    return JSON.parse(readFileSync(archivo, "utf-8"));
  } catch {
    return undefined;
  }
}

async function paso(repo: string, run: any): Promise<Paso> {
  const base: Paso = {
    id: run.id,
    url: run.html_url,
    fecha: run.run_started_at ?? run.created_at,
    rama: run.head_branch,
    titulo: run.display_title ?? run.head_commit?.message?.split("\n")[0] ?? "",
    autor: run.head_commit?.author?.name ?? run.actor?.login ?? "",
    estado: "en-curso",
    sha: run.head_sha,
    segundos: run.updated_at && run.run_started_at ? Math.round((Date.parse(run.updated_at) - Date.parse(run.run_started_at)) / 1000) : undefined,
  };
  if (run.status !== "completed") return base;
  if (run.head_branch !== "contenido") {
    if (esDirecto(base.rama, base.titulo)) {
      const j = await pedirConCache(`/repos/${repo}/actions/runs/${run.id}/jobs`, 86400).catch(() => undefined); // ya ha terminado: no cambia
      base.directo = { revisado: ((j?.jobs ?? []) as any[]).some((t) => t.name === "revisar" && t.conclusion !== "skipped") };
    }
    if (base.directo && !base.directo.revisado) return { ...base, estado: "sin-revisar" };
    if (run.conclusion === "success") return { ...base, estado: "sincronizado" };
    return { ...base, estado: "error", error: await errorDe(repo, run).catch(() => undefined) };
  }

  const archivo = join(CACHE_DIR, repo.replace("/", "__"), `${run.id}.json`);
  const guardado = leerGuardado(archivo);
  if (guardado) {
    // los guardados antes del 12-12 sin aviso ni motivo se vuelven a leer (podían ser un fallo de GitHub o un «agrupado»)
    // y los errores sin explicar (antes del 12-12 por la noche)
    const viejo = (!guardado.resultado && !guardado.sinAviso && guardado.estado !== "agrupado") || (guardado.estado === "error" && !guardado.error);
    if (!viejo) return { ...base, ...guardado };
  }

  let resultado: Resultado | undefined;
  let agrupado = false;
  let fallo = false;
  // si falló hace poco, no se vuelve a intentar en cada pantalla (sería lento): cada 5 minutos como mucho
  const ultimoFallo = fallosRecientes.get(run.id);
  if (ultimoFallo && Date.now() - ultimoFallo.cuando < 5 * 60 * 1000) return { ...base, ...ultimoFallo.extra };
  try {
    resultado = await resultadoDelArtefacto(repo, run.id);
    if (!resultado) ({ resultado, agrupado } = await resultadoDelRegistro(repo, run.id));
    // se frenó o llevaba avisos, pero el cliente guardó otra cosa mientras se esperaba: el paso a medias no cuenta
    else if (run.conclusion === "success" && pudoEsperar(resultado)) agrupado = await habiaAlgoMasNuevo(repo, run.id);
  } catch {
    fallo = true; // GitHub no respondió: no se guarda, y se vuelve a intentar dentro de 5 minutos
  }
  // «agrupado»: el Guardián esperó, vio que el cliente había guardado algo más nuevo y lo revisó todo junto en la siguiente
  const estado: Paso["estado"] = agrupado ? "agrupado" : (resultado?.veredicto ?? (run.conclusion === "success" ? await acabadoBien(repo, run.id) : "error"));
  let estadoFinal = estado;
  let error: ErrorExplicado | undefined;
  if (estado === "error") {
    error = await errorDe(repo, run).catch(() => undefined);
    if (error?.frenado) estadoFinal = "frenado"; // se frenó, aunque no se pudo leer el aviso
  }
  const sinAviso: Paso["sinAviso"] = fallo ? "error" : !resultado && !agrupado ? "no-guardado" : undefined;
  const extra = { estado: estadoFinal, resultado: agrupado ? undefined : resultado, ...(sinAviso ? { sinAviso } : {}), ...(error && !error.frenado ? { error } : {}) };
  if (fallo) fallosRecientes.set(run.id, { cuando: Date.now(), extra });
  else {
    mkdirSync(join(CACHE_DIR, repo.replace("/", "__")), { recursive: true });
    writeFileSync(archivo, JSON.stringify(extra));
  }
  return { ...base, ...extra };
}

/** Solo se espera por si guarda algo más cuando se frena, hay avisos o se borra algo. */
const pudoEsperar = (r: Resultado) => r.veredicto !== "sin-cambios" && (r.veredicto !== "publicado" || r.borradas.length + r.fotosBorradas.length > 0);

async function habiaAlgoMasNuevo(repo: string, ejecucion: number): Promise<boolean> {
  const j = await pedirConCache(`/repos/${repo}/actions/runs/${ejecucion}/jobs`, 86400); // ya ha terminado: no cambia
  return masNuevo(j.jobs);
}

/** El Guardián deja un paso con este nombre cuando ve que el cliente ha guardado algo más (plantillas/guardian.yml). */
const masNuevo = (trabajos: any[] = []) => trabajos.some((t) => t.steps?.some((p: any) => p.name === "Hay algo más nuevo" && p.conclusion === "success"));

/** Una ejecución que acabó bien pero sin aviso que leer: qué hizo, según los trabajos que GitHub se saltó. */
async function acabadoBien(repo: string, ejecucion: number): Promise<"publicado" | "esperando" | "agrupado"> {
  const j = await pedirConCache(`/repos/${repo}/actions/runs/${ejecucion}/jobs`, 86400).catch(() => undefined); // ya ha terminado: no cambia
  const saltado = (nombre: string) => ((j?.jobs ?? []) as any[]).some((t) => t.name === nombre && t.conclusion === "skipped");
  if (saltado("revisar") || masNuevo(j?.jobs)) return "agrupado"; // había otro más nuevo y se revisó con él
  // revisado y sin publicar: espera el visto bueno (aunque el trabajo «publicar» se haya usado para escribir al cliente)
  const sinPasar = ((j?.jobs ?? []) as any[]).some((t) => t.steps?.some((p: any) => p.name.startsWith("Publicar (pasar") && p.conclusion === "skipped"));
  return saltado("publicar") || sinPasar ? "esperando" : "publicado";
}

/** Qué paso falló en una ejecución, en palabras normales. */
async function errorDe(repo: string, run: any): Promise<ErrorExplicado> {
  const j = await pedirConCache(`/repos/${repo}/actions/runs/${run.id}/jobs`, 86400); // ya ha terminado: no cambia
  const fallidos = (j.jobs as any[]).flatMap((t) => (t.steps ?? []).filter((p: any) => p.conclusion === "failure").map((p: any) => p.name as string));
  const tiempo = (j.jobs as any[]).some((t) => t.conclusion === "timed_out") ? "timed_out" : run.conclusion;
  return explicarError(fallidos, tiempo);
}

/** Los archivos de un artefacto («guardian» si no se dice otro) de una ejecución (o undefined si no hay o caducó). */
export async function zipDelArtefacto(repo: string, id: number, nombre = "guardian"): Promise<Map<string, Buffer> | undefined> {
  const a = await pedir(`/repos/${repo}/actions/runs/${id}/artifacts`);
  const art = (a.artifacts as any[]).find((x) => x.name === nombre && !x.expired);
  if (!art) return undefined;
  return leerZip(await pedir(`/repos/${repo}/actions/artifacts/${art.id}/zip`, "binario"));
}

/**
 * Una imagen del artefacto de una ejecución (comparacion.png, panel.png…), guardada en disco: un artefacto
 * no cambia nunca, así que solo se baja una vez (segunda tanda, mejora 1: la vista previa en la app).
 */
export async function imagenDelArtefacto(repo: string, id: number, nombre: string): Promise<Buffer | undefined> {
  if (!/^[\w-]+\.png$/.test(nombre)) return undefined;
  const archivo = join(CACHE_DIR, "artefactos", repo.replace("/", "__"), String(id), nombre);
  if (existsSync(archivo)) return readFileSync(archivo);
  const zip = await zipDelArtefacto(repo, id);
  const png = zip?.get(nombre) ?? zip?.get(`capturas/${nombre}`);
  if (!png) return undefined;
  mkdirSync(join(archivo, ".."), { recursive: true });
  writeFileSync(archivo, png);
  return png;
}

/** Un texto o una foto del panel. Ni flujos de GitHub, ni la configuración (carpetas y archivos con punto), ni programas. */
const esDeContenido = (ruta: string) => /\.(json|ya?ml|toml|mdx?|jpe?g|png)$/i.test(ruta) && !/(^|\/)\.|(^|\/)(package(-lock)?|tsconfig|wrangler|vercel|netlify)\.\w+$/i.test(ruta);

/**
 * El arreglo con un clic que dejó el Guardián en una ejecución (segunda tanda, mejora 2): los archivos ya
 * arreglados (dentro de `arreglo/` en el artefacto) y si siguen valiendo. Si el cliente ha vuelto a guardar
 * alguno de esos archivos después, el arreglo partiría de una versión vieja y desharía lo nuevo: no vale.
 */
export async function arregloDeEjecucion(repo: string, id: number, rama = "contenido"): Promise<{ archivos: Map<string, Buffer>; frases: string[]; cambiados: string[] } | undefined> {
  const zip = await zipDelArtefacto(repo, id);
  const json = zip?.get("arreglo/arreglo.json");
  if (!zip || !json) return undefined;
  const a = JSON.parse(json.toString("utf-8")) as Arreglo;
  const archivos = new Map<string, Buffer>();
  for (const [ruta, datos] of zip) if (ruta.startsWith("arreglo/") && ruta !== "arreglo/arreglo.json") archivos.set(ruta.slice("arreglo/".length), datos);
  // el artefacto lo escribe el trabajo que ejecuta los programas de la web: solo valen textos y fotos que ya están en ella
  const raro = [...archivos.keys()].find((r) => !esDeContenido(r) || !Object.hasOwn(a.huellas, r));
  if (raro) throw new Error(`El arreglo quiere cambiar «${raro}», que no es un texto ni una foto del cliente. No se ha tocado nada.`);
  const cambiados: string[] = [];
  for (const [ruta, huella] of Object.entries(a.huellas)) {
    const ahora = await pedir(`/repos/${repo}/contents/${enDireccion(ruta)}?ref=${rama}`).catch((e) => {
      if (e instanceof ErrorGitHub && e.estado === 404) return undefined; // el cliente lo ha borrado
      throw e;
    });
    if (ahora?.sha !== huella) cambiados.push(ruta);
  }
  return { archivos, frases: frasesDelArreglo(a), cambiados };
}

async function resultadoDelArtefacto(repo: string, id: number): Promise<Resultado | undefined> {
  const zip = await zipDelArtefacto(repo, id);
  if (!zip) return undefined;
  const json = zip.get("resultado.json");
  if (json) return JSON.parse(json.toString("utf-8"));
  const md = zip.get("aviso.md");
  return md ? avisoAResultado(md.toString("utf-8")) : undefined;
}

async function resultadoDelRegistro(repo: string, id: number): Promise<{ resultado?: Resultado; agrupado: boolean }> {
  const j = await pedir(`/repos/${repo}/actions/runs/${id}/jobs`);
  const trabajo = (j.jobs as any[]).find((x) => x.name === "revisar");
  if (!trabajo) return { agrupado: false };
  if (trabajo.conclusion === "skipped" || masNuevo(j.jobs)) return { agrupado: true };
  const aviso = avisoDelRegistro(await pedir(`/repos/${repo}/actions/jobs/${trabajo.id}/logs`, "texto"));
  return { resultado: aviso ? avisoAResultado(aviso) : undefined, agrupado: false };
}

/**
 * ¿Salió el correo al cliente? Se sabe por los pasos que dio GitHub en un cambio frenado. Si falla, el paso sale
 * igual como bueno (el cambio ya está revisado): lo que lo cuenta es el aviso que va detrás.
 */
export function correoDeLosPasos(pasos: { name: string; conclusion: string | null }[]): "sale" | "falla" | "sin-poner" | undefined {
  const correo = pasos.find((p) => p.name === "Correo al cliente")?.conclusion;
  if (!correo) return undefined;
  if (correo === "skipped") return "sin-poner";
  return correo === "success" && pasos.find((p) => p.name === "Avisar si el correo no ha salido")?.conclusion !== "success" ? "sale" : "falla";
}

/** Lo mismo con la ejecución entera. Sin los datos del correo, «publicar» se salta y viene sin pasos. */
export function correoDeLosTrabajos(trabajos: { name: string; conclusion: string | null; steps?: { name: string; conclusion: string | null }[] }[]) {
  if (trabajos.some((t) => t.name === "publicar" && t.conclusion === "skipped")) return "sin-poner" as const;
  return correoDeLosPasos(trabajos.flatMap((t) => t.steps ?? []));
}

export async function estadoCorreo(repo: string, ejecucion: number) {
  const j = await pedirConCache(`/repos/${repo}/actions/runs/${ejecucion}/jobs`, 86400); // ya ha terminado: no cambia
  return correoDeLosTrabajos(j.jobs);
}

/**
 * ¿Le llegan los correos al cliente? Lo dice el último que tenía que salir. Un cambio frenado siempre manda uno; uno
 * publicado con avisos o que espera el visto bueno, solo si están encendidos (AVISOS_AL_CLIENTE): si no salió, se mira el anterior.
 */
export async function correoAlCliente(pasos: Pick<Paso, "id" | "rama" | "estado">[], leer: (id: number) => ReturnType<typeof estadoCorreo>) {
  for (const p of pasos) {
    if (p.rama !== "contenido" || !["frenado", "publicado-con-avisos", "esperando"].includes(p.estado)) continue;
    const correo = await leer(p.id);
    if (p.estado === "frenado" || correo === "sale" || correo === "falla") return correo;
  }
  return undefined;
}
