// Lectura de GitHub. La app solo escribe en una web proponiendo cambios con una pull request (al final).
// Usa la API REST con un token: GITHUB_TOKEN o GH_TOKEN, o el de la herramienta «gh» si está instalada.
// Sin token solo se pueden leer repositorios públicos, y GitHub limita a 60 consultas por hora.
//
// Lo que ya no puede cambiar (una ejecución terminada, su aviso) se guarda en datos/cache/ para no
// pedirlo otra vez; lo demás se guarda 1 minuto en memoria.
import { esDirecto } from "./directos.js";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { avisoAResultado, avisoDelRegistro } from "./aviso.js";
import { leerZip } from "./zip.js";
import { explicarError, type ErrorExplicado } from "./error-guardian.js";
import { ARCHIVO_VERSION, entradasDelArbol, type VersionGuardian } from "./instalar.js";
import type { EjecucionPublicar } from "./publicado.js";
import type { Resultado } from "../guardian/resultado.js";
import { type Arreglo, frasesDelArreglo } from "../guardian/arreglos.js";
import type { Vigilancia } from "../vigilar/vigilar.js";
import { fechaCaducidadToken, problemasDelVigilante, type ProblemaVigilante } from "./vigilante.js";

// GITHUB_API solo se cambia en las pruebas, para hablar con un GitHub de mentira
const API = process.env.GITHUB_API ?? "https://api.github.com";
/** Cuánto se espera a GitHub. Sin límite, una conexión colgada dejaría la pantalla cargando para siempre. */
const ESPERA = Number(process.env.GITHUB_ESPERA ?? 20_000);
let tokenGuardado: string | null | undefined;

/** Donde la pantalla «Token de GitHub» guarda el token. No se sube a GitHub (.gitignore). */
export const ARCHIVO_TOKEN = join("datos", "token-github.txt");

export function token(): string | null {
  if (tokenGuardado !== undefined) return tokenGuardado;
  tokenGuardado = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || (existsSync(ARCHIVO_TOKEN) ? readFileSync(ARCHIVO_TOKEN, "utf-8").trim() : "") || null;
  if (!tokenGuardado) {
    try {
      tokenGuardado = execFileSync("gh", ["auth", "token"], { encoding: "utf-8", stdio: ["ignore", "pipe", "ignore"] }).trim() || null;
    } catch {
      tokenGuardado = null;
    }
  }
  return tokenGuardado;
}

/** `estado` es lo que contestó GitHub (404, 503…); 0, el modo sin internet, y SIN_CONEXION, que no contestó. */
export const SIN_CONEXION = -1;
export class ErrorGitHub extends Error {
  /** Si se ha llegado al tope de preguntas de GitHub, cuándo se puede volver a preguntar. */
  hasta?: Date;
  /** Falló al mandar algo, no al leer: casi siempre es que al token le falta permiso de escritura. */
  alEscribir?: boolean;
  constructor(public estado: number, mensaje: string) {
    super(mensaje);
  }
}

let ultimoFallo: ErrorGitHub | undefined;
/** Por qué no se puede leer GitHub ahora, si es por algo general (sin conexión, clave caducada, tope o avería). */
export const falloDeGitHub = () => ultimoFallo;

// GitHub corta si se le hacen más de 100 preguntas a la vez: las demás esperan su turno.
const A_LA_VEZ = 30;
let enMarcha = 0;
const cola: (() => void)[] = [];
async function porTurno<T>(hacer: () => Promise<T>): Promise<T> {
  if (enMarcha >= A_LA_VEZ) await new Promise<void>((ok) => cola.push(ok)); // quien acaba le pasa su sitio
  else enMarcha++;
  try {
    return await hacer();
  } finally {
    const siguiente = cola.shift();
    if (siguiente) siguiente();
    else enMarcha--;
  }
}

/** Todas las preguntas a GitHub pasan por aquí: o contesta bien, o sale un ErrorGitHub que dice qué ha pasado. */
async function llamar(ruta: string, opciones: RequestInit, espera = ESPERA): Promise<Response> {
  // GitHub ha pedido esperar: insistir no sirve y puede acabar en un bloqueo
  if (ultimoFallo?.hasta && +ultimoFallo.hasta > Date.now()) throw ultimoFallo;
  const url = ruta.startsWith("http") ? ruta : API + ruta;
  const escribe = !!opciones.method && opciones.method !== "GET";
  const r = await porTurno(() => fetch(url, { ...opciones, signal: AbortSignal.timeout(espera) })).catch(sinConexion);
  // ronda 6, mejora 1: GitHub dice en cada respuesta cuándo caduca el token (si caduca)
  const caduca = fechaCaducidadToken(r.headers.get("github-authentication-token-expiration"));
  if (caduca) tokenCaduca = caduca;
  if (r.ok || r.status === 304) {
    ultimoFallo = undefined;
    return r;
  }
  const e = new ErrorGitHub(r.status, `GitHub respondió ${r.status} a ${escribe ? `${opciones.method} ` : ""}${ruta}${escribe ? `: ${(await r.text().catch(() => "")).slice(0, 200)}` : ""}`);
  e.alEscribir = escribe;
  if ([403, 429].includes(r.status)) {
    const espera = Number(r.headers.get("retry-after")); // en segundos: demasiadas seguidas
    if (espera) e.hasta = new Date(Date.now() + espera * 1000);
    else if (r.headers.get("x-ratelimit-remaining") === "0") e.hasta = new Date(Number(r.headers.get("x-ratelimit-reset")) * 1000); // las de esta hora
  }
  if (r.status === 401 || r.status >= 500 || e.hasta) ultimoFallo = e; // un 404 o un permiso son de una sola web
  throw e;
}
function sinConexion(e: any): never {
  throw (ultimoFallo = new ErrorGitHub(SIN_CONEXION, `${e?.message ?? e}${e?.cause?.code ? ` (${e.cause.code})` : ""}`));
}

const memoria = new Map<string, { hasta: number; leido: number; valor: unknown }>();
const CACHE_DIR = "datos/cache";

// Ronda 5, mejora 5: «modo sin internet» (para enseñar la app sin depender de la wifi ni de GitHub):
// se usa solo lo que ya hay guardado en este ordenador y nunca se llama a GitHub.
const ARCHIVO_SIN_INTERNET = join("datos", "sin-internet");
let sinInternet = process.env.GUARDIAN_SIN_INTERNET === "1" || existsSync(ARCHIVO_SIN_INTERNET);
export function modoSinInternet(activar?: boolean): boolean {
  if (activar !== undefined) sinInternet = activar;
  return sinInternet;
}

let tokenCaduca: Date | undefined;
/** Cuándo caduca el token de la app, según la última respuesta de GitHub (undefined: no caduca o no se sabe). */
export const caducidadDelToken = () => tokenCaduca;

// La marca que pone GitHub a cada respuesta (ETag). Si se la enseñamos y nada ha cambiado, contesta «304, igual que
// antes», y esa pregunta no gasta de las 5.000 por hora.
const marcas = new Map<string, { marca: string; valor: unknown }>();

async function pedir(ruta: string, como: "json" | "binario" | "texto" = "json", conMarca = false): Promise<any> {
  if (sinInternet) throw new ErrorGitHub(0, "Modo sin internet: solo se enseña lo que ya estaba guardado");
  const t = token();
  const antes = conMarca ? marcas.get(ruta) : undefined;
  const r = await llamar(ruta, {
    headers: { ...(antes ? { "If-None-Match": antes.marca } : {}), Accept: como === "json" ? "application/vnd.github+json" : "*/*", "User-Agent": "guardian-app", "X-GitHub-Api-Version": "2022-11-28", ...(t ? { Authorization: `Bearer ${t}` } : {}) },
    redirect: "follow",
  }, como === "binario" ? ESPERA * 3 : ESPERA);
  // si se corta a mitad, o contesta la página de una wifi en vez de GitHub, también es no tener conexión
  if (como === "binario") return Buffer.from(await r.arrayBuffer().catch(sinConexion));
  if (r.status === 304) return antes!.valor;
  const valor = await (como === "texto" ? r.text() : r.json()).catch(sinConexion);
  const marca = r.headers.get("etag");
  if (conMarca && marca) marcas.set(ruta, { marca, valor });
  return valor;
}

// Mejora 1 de la ronda 5 (pantallas al instante): lo leído se guarda en memoria y en disco. Si ya ha
// caducado, se da al momento lo que se sabía y se pide lo nuevo por detrás; la pantalla dice de cuándo es.
const ARCHIVO_MEMORIA = process.env.GUARDIAN_CACHE_DISCO ?? join(CACHE_DIR, "memoria.json");
const enCamino = new Map<string, Promise<unknown>>();
let masViejo = 0; // lo más antiguo que se ha servido desde la última pantalla (en ms desde 1970)

let memoriaCargada = false; // el disco se lee una sola vez: si no, vaciar la memoria traería otra vez lo viejo
function cargarMemoria() {
  if (memoriaCargada) return;
  memoriaCargada = true;
  if (memoria.size || !existsSync(ARCHIVO_MEMORIA)) return;
  try {
    for (const [k, v] of Object.entries(JSON.parse(readFileSync(ARCHIVO_MEMORIA, "utf-8")))) memoria.set(k, v as any);
  } catch {
    /* archivo roto: se empieza de cero */
  }
}

let guardando: NodeJS.Timeout | undefined;
function guardarMemoria() {
  clearTimeout(guardando);
  guardando = setTimeout(escribirMemoria, 200);
  guardando.unref();
}
function escribirMemoria() {
  try {
    mkdirSync(join(ARCHIVO_MEMORIA, ".."), { recursive: true });
    writeFileSync(ARCHIVO_MEMORIA, JSON.stringify(Object.fromEntries(memoria)));
  } catch {
    /* es solo una copia: con el disco lleno o el archivo bloqueado, la app sigue con lo que tiene en memoria */
  }
}

// Lo que falla también se recuerda (solo en memoria): si no, un repositorio que el token no puede ver se
// volvía a preguntar en cada pantalla, y cada clic del menú esperaba a GitHub (medido el 22-12: 1,4 a 2,1 s).
const fallos = new Map<string, { hasta: number; error: unknown }>();
const SEGUNDOS_FALLO = 30; // un corte de GitHub se reintenta pronto; un 404 dura lo mismo que un dato bueno

function traer(clave: string, segundos: number, hacer: () => Promise<unknown>): Promise<unknown> {
  if (!enCamino.has(clave))
    enCamino.set(
      clave,
      hacer()
        .then((valor) => {
          fallos.delete(clave);
          memoria.set(clave, { hasta: Date.now() + segundos * 1000, leido: Date.now(), valor });
          guardarMemoria();
          return valor;
        })
        .catch((error) => {
          const noEsta = error instanceof ErrorGitHub && error.estado === 404;
          // si ya no está, lo de antes no vale; si es un corte, se sigue enseñando lo que se sabía
          if (noEsta) memoria.delete(clave);
          fallos.set(clave, { hasta: Date.now() + (noEsta ? segundos : Math.min(segundos, SEGUNDOS_FALLO)) * 1000, error });
          throw error;
        })
        .finally(() => enCamino.delete(clave)),
    );
  return enCamino.get(clave)!;
}

/**
 * Hace algo lento (preguntar a GitHub, abrir la web publicada) una vez y recuerda el resultado o el fallo:
 * al día, se da; caducado, se da igual y se pone al día por detrás. Así ninguna pantalla espera dos veces.
 */
export async function conMemoria<T>(clave: string, segundos: number, hacer: () => Promise<T>): Promise<T> {
  cargarMemoria();
  const porDetras = () => !sinInternet && void traer(clave, segundos, hacer).catch(() => {});
  const c = memoria.get(clave);
  if (c && porReleer.delete(clave) && !sinInternet) {
    // se espera a GitHub, pero poco: si tarda o se corta, vale lo de antes (si ha contestado que ya no está, no)
    const viejo = Symbol();
    const tope = new Promise<typeof viejo>((ok) => setTimeout(ok, ESPERA_RELEER, viejo).unref());
    const nuevo = await Promise.race([traer(clave, segundos, hacer), tope]).catch((e) => {
      if (!memoria.has(clave)) throw e;
      return viejo;
    });
    if (nuevo !== viejo) return nuevo as T;
  }
  if (c) {
    if (c.hasta <= Date.now() && !((fallos.get(clave)?.hasta ?? 0) > Date.now())) porDetras();
    if (!masViejo || c.leido < masViejo) masViejo = c.leido;
    return c.valor as T;
  }
  const f = fallos.get(clave);
  if (f) {
    if (f.hasta <= Date.now()) porDetras();
    throw f.error;
  }
  return traer(clave, segundos, hacer) as Promise<T>;
}

/** Igual que pedir(), pero recordando lo leído (conMemoria). */
export const pedirConCache = (ruta: string, segundos = 60): Promise<any> => conMemoria(ruta, segundos, () => pedir(ruta, "json", true));

/** Segundos que tiene lo más antiguo que se ha enseñado desde la última vez que se preguntó (0 si todo es nuevo). */
export function edadDeLoServido(): number {
  const edad = masViejo ? (Date.now() - masViejo) / 1000 : 0;
  masViejo = 0;
  return edad;
}

// Lo que hay que volver a leer antes de enseñarlo. Lo usa «Instalar el Guardián»: Marcos vuelve ahí justo después
// de aceptar algo en GitHub, y con lo de hace cinco minutos parecía que no había servido (23-12).
const porReleer = new Set<string>();
const ESPERA_RELEER = 6000;
export function releer(repo: string) {
  cargarMemoria();
  for (const k of memoria.keys()) if ((k.includes(`${repo}/`) && !k.endsWith("/jobs")) || k.endsWith(repo)) porReleer.add(k);
  if (!sinInternet) for (const k of [...fallos.keys()]) if (k.includes(repo)) fallos.delete(k);
}

/**
 * Olvida lo leído de GitHub (en memoria y en el disco) para que la próxima pantalla lo pida de nuevo. Con un
 * repositorio, solo lo suyo: si no, después de cada botón había que volver a leer todas las webs.
 */
function olvidarLoLeido(repo?: string) {
  cargarMemoria();
  for (const m of [memoria, fallos]) for (const k of [...m.keys()]) if (!repo || k.includes(repo)) m.delete(k);
  guardarMemoria();
}

export function vaciarCache() {
  memoria.clear();
  fallos.clear();
  fallosRecientes.clear(); // «Actualizar» vuelve a intentar también lo que falló
  masViejo = 0;
  escribirMemoria();
}

/** Guarda el token en este ordenador y comprueba que GitHub lo acepta. Devuelve el usuario o un error. */
export async function guardarToken(t: string): Promise<{ usuario?: string; error?: string }> {
  t = t.trim();
  if (!/^(github_pat_|ghp_)[A-Za-z0-9_]{20,}$/.test(t)) return { error: "Eso no parece un token de GitHub: empieza por «github_pat_» o «ghp_»." };
  const r = await fetch(`${API}/user`, { headers: { Authorization: `Bearer ${t}`, "User-Agent": "guardian-app", Accept: "application/vnd.github+json" }, signal: AbortSignal.timeout(ESPERA) }).catch(() => undefined);
  if (!r) return { error: "No se ha podido llegar a GitHub. Mira la conexión a internet." };
  if (r.status === 401) return { error: "GitHub dice que ese token no vale (puede que haya caducado o esté mal copiado)." };
  const usuario = r.ok ? ((await r.json()) as any).login : undefined;
  mkdirSync("datos", { recursive: true });
  writeFileSync(ARCHIVO_TOKEN, t + "\n", { mode: 0o600 });
  tokenGuardado = t;
  marcas.clear(); // con otra clave se puede ver otra cosa
  ultimoFallo = undefined;
  olvidarLoLeido();
  return { usuario };
}

async function existe(ruta: string): Promise<boolean> {
  try {
    await pedirConCache(ruta, 300);
    return true;
  } catch (e) {
    if (e instanceof ErrorGitHub && e.estado === 404) return false;
    throw e;
  }
}

export interface EstadoRepo {
  repo: string;
  url: string;
  privado: boolean;
  ramaPrincipal: string;
  guardianInstalado: boolean;
  ramaContenido: boolean;
  /** Versión de la herramienta que lleva la web (.guardian/version.json); null si no la apunta. */
  version?: VersionGuardian | null;
  /** La dirección de la web publicada, si está puesta en GitHub («Website» del repositorio). */
  web?: string;
}

export async function estadoRepo(repo: string): Promise<EstadoRepo> {
  const r = await pedirConCache(`/repos/${repo}`, 300);
  const [guardianInstalado, ramaContenido] = await Promise.all([existe(`/repos/${repo}/contents/.github/workflows/guardian.yml?ref=main`), existe(`/repos/${repo}/branches/contenido`)]);
  let version: VersionGuardian | null | undefined;
  if (guardianInstalado) {
    const v = await leerArchivo(repo, ARCHIVO_VERSION).catch(() => undefined);
    version = v ? JSON.parse(v) : null;
  }
  return { repo, url: r.html_url, privado: r.private, ramaPrincipal: r.default_branch, guardianInstalado, ramaContenido, version, web: r.homepage || undefined };
}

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
  const extra = { estado: estadoFinal, resultado, ...(sinAviso ? { sinAviso } : {}), ...(error && !error.frenado ? { error } : {}) };
  if (fallo) fallosRecientes.set(run.id, { cuando: Date.now(), extra });
  else {
    mkdirSync(join(CACHE_DIR, repo.replace("/", "__")), { recursive: true });
    writeFileSync(archivo, JSON.stringify(extra));
  }
  return { ...base, ...extra };
}

/** Una ejecución que acabó bien pero sin aviso que leer: qué hizo, según los trabajos que GitHub se saltó. */
async function acabadoBien(repo: string, ejecucion: number): Promise<"publicado" | "esperando" | "agrupado"> {
  const j = await pedirConCache(`/repos/${repo}/actions/runs/${ejecucion}/jobs`, 86400).catch(() => undefined); // ya ha terminado: no cambia
  const saltado = (nombre: string) => ((j?.jobs ?? []) as any[]).some((t) => t.name === nombre && t.conclusion === "skipped");
  if (saltado("revisar")) return "agrupado"; // había otro más nuevo y se revisó con él
  return saltado("publicar") ? "esperando" : "publicado"; // revisado y sin publicar: espera el visto bueno
}

/** Qué paso falló en una ejecución, en palabras normales. */
async function errorDe(repo: string, run: any): Promise<ErrorExplicado> {
  const j = await pedirConCache(`/repos/${repo}/actions/runs/${run.id}/jobs`, 86400); // ya ha terminado: no cambia
  const fallidos = (j.jobs as any[]).flatMap((t) => (t.steps ?? []).filter((p: any) => p.conclusion === "failure").map((p: any) => p.name as string));
  const tiempo = (j.jobs as any[]).some((t) => t.conclusion === "timed_out") ? "timed_out" : run.conclusion;
  return explicarError(fallidos, tiempo);
}

/** Los archivos de un artefacto («guardian» si no se dice otro) de una ejecución (o undefined si no hay o caducó). */
async function zipDelArtefacto(repo: string, id: number, nombre = "guardian"): Promise<Map<string, Buffer> | undefined> {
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

/** Estado de un flujo en GitHub: «active», «disabled_inactivity», «disabled_manually»… (ronda 6, mejora 1). */
export async function estadoFlujo(repo: string, flujo: string): Promise<{ estado: string; url: string } | undefined> {
  const f = await pedirConCache(`/repos/${repo}/actions/workflows/${flujo}`, 600).catch((e) => {
    if (e instanceof ErrorGitHub && e.estado === 404) return undefined;
    throw e;
  });
  return f ? { estado: f.state, url: f.html_url } : undefined;
}

/** El último cambio de una rama: quién lo subió (mensaje), cuándo y su huella (ronda 6, mejora 1). */
export async function cabezaDeRama(repo: string, rama: string): Promise<{ sha: string; mensaje: string; fecha: string } | undefined> {
  const b = await pedirConCache(`/repos/${repo}/branches/${rama}`, 60).catch(() => undefined);
  return b ? { sha: b.commit.sha, mensaje: b.commit.commit.message, fecha: b.commit.commit.committer?.date ?? b.commit.commit.author?.date } : undefined;
}

/** Dónde corre la vigilancia diaria de las webs publicadas (segunda tanda, mejora 3): tfm es público. */
export const REPO_VIGILANCIA = process.env.GUARDIAN_REPO_VIGILANCIA ?? "MarcosMT2004/tfm";
export interface InformeVigilancia {
  fecha: string;
  url: string; // la ejecución en GitHub
  webs: Vigilancia[];
}

/** La última vigilancia terminada (o undefined si todavía no ha corrido ninguna). */
export async function ultimaVigilancia(repo = REPO_VIGILANCIA): Promise<InformeVigilancia | undefined> {
  const runs = await pedirConCache(`/repos/${repo}/actions/workflows/vigilar.yml/runs?status=completed&per_page=1`, 600);
  const run = (runs.workflow_runs as any[])[0];
  if (!run) return undefined;
  // el informe de una ejecución terminada no cambia: se baja una vez (null: no dejó informe)
  const webs = await conMemoria<Vigilancia[] | null>(`vigilancia:${repo}:${run.id}`, 86400, async () => {
    const json = (await zipDelArtefacto(repo, run.id, "vigilancia"))?.get("vigilancia.json");
    return json ? JSON.parse(json.toString("utf-8")).webs : null;
  });
  return webs ? { fecha: run.run_started_at, url: run.html_url, webs } : undefined;
}

/**
 * Lanza un flujo de GitHub Actions de una web (segunda tanda, mejora 5: «Deshacer» desde la app). No cambia
 * nada por sí mismo: el flujo hace el trabajo y deja su historia en GitHub. Hace falta permiso «Actions».
 */
export async function lanzarFlujo(repo: string, flujo: string, rama: string, entradas: Record<string, string> = {}): Promise<void> {
  await enviar(`/repos/${repo}/actions/workflows/${flujo}/dispatches`, "POST", { ref: rama, inputs: entradas });
  olvidarLoLeido(repo); // el historial cambia: que se vuelva a leer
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
  if (trabajo.conclusion === "skipped") return { agrupado: true };
  const aviso = avisoDelRegistro(await pedir(`/repos/${repo}/actions/jobs/${trabajo.id}/logs`, "texto"));
  return { resultado: aviso ? avisoAResultado(aviso) : undefined, agrupado: false };
}

// ---------- Escribir (solo con pull requests) ----------
// La app no cambia nunca una web directamente: deja los cambios en una rama nueva y abre una pull
// request. Marcos la mira en GitHub y decide si la acepta. Hace falta un token con permiso para
// «Contents», «Pull requests» y «Workflows» de escritura (Workflows hace falta para cambiar .github/workflows).

/** Ronda 5, mejora 10: ramas que dejó la app («guardian-…») cuya pull request ya se cerró o aceptó. */
export async function ramasViejas(repo: string): Promise<string[]> {
  const dueno = repo.split("/")[0];
  const ramas = ((await pedirConCache(`/repos/${repo}/branches?per_page=100`, 300)) as any[]).map((b) => b.name as string).filter((n) => /^guardian-[\w-]+$/.test(n));
  // se pregunta por todas a la vez: una detrás de otra se notaba al esperar
  const cerrada = await Promise.all(ramas.map(async (rama) => {
    const prs = (await pedirConCache(`/repos/${repo}/pulls?head=${dueno}:${rama}&state=all`, 300)) as any[];
    return prs.length > 0 && prs.every((p) => p.state === "closed");
  }));
  return ramas.filter((_, i) => cerrada[i]);
}

/** Borra esas ramas (la app nunca toca otras). Devuelve las borradas. */
export async function borrarRamasViejas(repo: string): Promise<string[]> {
  const viejas = await ramasViejas(repo);
  for (const rama of viejas) await enviar(`/repos/${repo}/git/refs/heads/${rama}`, "DELETE");
  olvidarLoLeido(repo);
  return viejas;
}

async function enviar(ruta: string, metodo: "POST" | "PATCH" | "DELETE", cuerpo?: unknown): Promise<any> {
  if (sinInternet) throw new ErrorGitHub(0, "Modo sin internet: no se puede proponer nada a GitHub");
  const t = token();
  if (!t) throw new ErrorGitHub(401, "Hace falta un token de GitHub para proponer cambios");
  const r = await llamar(ruta, {
    method: metodo,
    headers: { Accept: "application/vnd.github+json", "User-Agent": "guardian-app", "X-GitHub-Api-Version": "2022-11-28", Authorization: `Bearer ${t}`, "Content-Type": "application/json" },
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  });
  return r.status === 204 ? {} : r.json();
}

/** La ruta de un archivo dentro de una dirección: un nombre con «#», «?» o tildes también vale. */
const enDireccion = (ruta: string) => ruta.split("/").map(encodeURIComponent).join("/");

/**
 * Un archivo de texto de la web (rama main), o undefined si no está. Con `fresco`, sin usar lo guardado:
 * hace falta al proponer un cambio, para no partir de una versión vieja y deshacer lo que hubiera.
 */
export async function leerArchivo(repo: string, ruta: string, rama = "main", fresco = false): Promise<string | undefined> {
  try {
    const camino = `/repos/${repo}/contents/${enDireccion(ruta)}?ref=${rama}`;
    const r = fresco ? await pedir(camino) : await pedirConCache(camino, 300);
    // de más de 1 MB, GitHub no manda el contenido aquí (llega vacío): se pide aparte
    if (r.encoding === "none") return (await leerBinario(repo, r.sha)).toString("utf-8");
    return Buffer.from(r.content, "base64").toString("utf-8");
  } catch (e) {
    if (e instanceof ErrorGitHub && e.estado === 404) return undefined;
    throw e;
  }
}

const esTexto = (b: Buffer) => !b.includes(0) && Buffer.from(b.toString("utf-8"), "utf-8").equals(b);

/**
 * Deja `archivos` en una rama nueva de `repo` (a partir de main) y abre una pull request.
 * `renovar` es una carpeta que se sustituye entera (se borra lo que ya no venga). Devuelve su dirección.
 */
export async function abrirPullRequest(
  repo: string,
  o: { rama: string; titulo: string; cuerpo: string; archivos: Map<string, Buffer>; renovar?: string; base?: string; borrar?: string[] },
): Promise<string> {
  const destino = o.base ?? "main"; // los arreglos del contenido van a la rama del cliente («contenido»)
  const base = (await pedir(`/repos/${repo}/git/ref/heads/${destino}`)).object.sha as string;
  const commitBase = await pedir(`/repos/${repo}/git/commits/${base}`);
  const arbolBase = await pedir(`/repos/${repo}/git/trees/${commitBase.tree.sha}?recursive=1`);
  const remotos = (arbolBase.tree as any[]).filter((x) => x.type === "blob").map((x) => x.path as string);
  // solo se borra lo que sigue estando: GitHub no deja borrar dos veces
  const arbol: object[] = (o.borrar ?? []).filter((r) => remotos.includes(r)).map((r) => ({ path: r, mode: "100644", type: "blob", sha: null }));
  for (const e of entradasDelArbol(o.archivos, remotos, o.renovar ?? "\0")) {
    if (!e.datos) arbol.push({ path: e.path, mode: e.mode, type: e.type, sha: null });
    else if (esTexto(e.datos)) arbol.push({ path: e.path, mode: e.mode, type: e.type, content: e.datos.toString("utf-8") });
    else arbol.push({ path: e.path, mode: e.mode, type: e.type, sha: (await enviar(`/repos/${repo}/git/blobs`, "POST", { content: e.datos.toString("base64"), encoding: "base64" })).sha });
  }
  const nuevoArbol = await enviar(`/repos/${repo}/git/trees`, "POST", { base_tree: commitBase.tree.sha, tree: arbol });
  if (nuevoArbol.sha === commitBase.tree.sha) {
    // la web ya lo tiene (p. ej. la PR se aceptó en GitHub): lo guardado de antes ya no vale
    olvidarLoLeido(repo);
    throw new ErrorGitHub(200, "No hay nada que cambiar: la web ya tiene estos archivos");
  }
  const commit = await enviar(`/repos/${repo}/git/commits`, "POST", { message: o.titulo, tree: nuevoArbol.sha, parents: [base] });
  try {
    await enviar(`/repos/${repo}/git/refs`, "POST", { ref: `refs/heads/${o.rama}`, sha: commit.sha });
  } catch (e) {
    // la rama ya existía (una propuesta anterior sin aceptar): se pone al día
    if (!(e instanceof ErrorGitHub && e.estado === 422)) throw e;
    await enviar(`/repos/${repo}/git/refs/heads/${o.rama}`, "PATCH", { sha: commit.sha, force: true });
  }
  olvidarLoLeido(repo);
  try {
    return (await enviar(`/repos/${repo}/pulls`, "POST", { title: o.titulo, head: o.rama, base: destino, body: o.cuerpo })).html_url;
  } catch (e) {
    if (!(e instanceof ErrorGitHub && e.estado === 422)) throw e;
    const [dueno] = repo.split("/");
    const abiertas = await pedir(`/repos/${repo}/pulls?head=${dueno}:${o.rama}&state=open`);
    if (abiertas[0]) {
      // la propuesta de antes ya lleva lo nuevo: que su texto también lo diga
      await enviar(`/repos/${repo}/pulls/${abiertas[0].number}`, "PATCH", { title: o.titulo, body: o.cuerpo });
      return abiertas[0].html_url;
    }
    throw e;
  }
}

/** Las últimas ejecuciones de un flujo de la web en main (idea 4: ¿se ha publicado?). */
export async function ejecucionesDe(repo: string, flujo: string): Promise<EjecucionPublicar[]> {
  const d = await pedirConCache(`/repos/${repo}/actions/workflows/${flujo}/runs?branch=main&per_page=10`, 30);
  return (d.workflow_runs as any[]).map((r) => ({ creada: r.created_at, status: r.status, conclusion: r.conclusion, url: r.html_url }));
}

/**
 * Ronda 6, mejora 1: lo que falla en la vigilancia de todas las webs (flujo «Vigilar» apagado o sin pasar,
 * token que caduca). Si GitHub no responde, no se inventa nada: lista vacía.
 */
export async function problemasDeLaVigilancia(ahora = new Date()): Promise<ProblemaVigilante[]> {
  const [flujo, vigilancia] = await Promise.all([estadoFlujo(REPO_VIGILANCIA, "vigilar.yml").catch(() => undefined), ultimaVigilancia().catch(() => undefined)]);
  if (!flujo && !vigilancia && !tokenCaduca) return [];
  return problemasDelVigilante({ ahora, vigilancia, flujoVigilar: flujo?.estado, caducaToken: tokenCaduca, urlFlujo: flujo?.url });
}

/** Las últimas 100 versiones de una rama, de la más nueva a la más vieja (ronda 9, máquina del tiempo). */
export async function versionesDe(repo: string, rama = "contenido"): Promise<{ sha: string; fecha: string; titulo: string }[]> {
  const r = await pedirConCache(`/repos/${repo}/commits?sha=${rama}&per_page=100`, 60);
  return (r as any[]).map((c) => ({ sha: c.sha, fecha: c.commit.committer.date, titulo: String(c.commit.message).split("\n")[0] }));
}

/** Un archivo que no es texto (una foto), por su huella. */
export async function leerBinario(repo: string, sha: string): Promise<Buffer> {
  return Buffer.from((await pedir(`/repos/${repo}/git/blobs/${sha}`)).content, "base64");
}

/** Los nombres de los archivos de la raíz de una rama (ronda 6: ¿la web usa npm o Python?). */
export async function archivosDeLaRaiz(repo: string, rama = "main"): Promise<string[]> {
  const l = await pedir(`/repos/${repo}/contents/?ref=${rama}`);
  return (l as any[]).filter((x) => x.type === "file").map((x) => x.name as string);
}

/** Ronda 6, mejora 6: las propuestas abiertas de Dependabot (actualizaciones ya probadas o por probar). */
export async function actualizacionesAbiertas(repo: string): Promise<{ numero: number; titulo: string; url: string; fecha: string }[]> {
  const prs = await pedirConCache(`/repos/${repo}/pulls?state=open&per_page=50`, 300);
  return (prs as any[]).filter((p) => p.user?.login === "dependabot[bot]").map((p) => ({ numero: p.number, titulo: p.title, url: p.html_url, fecha: p.created_at }));
}

/** La propuesta de esa rama que sigue abierta y lleva ya esta versión de la herramienta (la huella va en su texto). */
export async function propuestaAbierta(repo: string, rama: string, huella: string): Promise<string | undefined> {
  const prs = (await pedirConCache(`/repos/${repo}/pulls?state=open&per_page=50`, 60)) as any[];
  const pr = prs.find((p) => p.head?.ref === rama && String(p.body ?? "").includes(huella));
  if (!pr) return undefined;
  // si se aceptó otra propuesta que toca el mismo archivo, GitHub ya no deja aceptar esta: es como si no estuviera, y se
  // puede preparar otra vez sobre lo de ahora (abrirPullRequest pone al día la misma rama)
  const choca = await pedirConCache(`/repos/${repo}/pulls/${pr.number}`, 60).then((p: any) => p.mergeable === false, () => false);
  return choca ? undefined : pr.html_url;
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
 * publicado con avisos, solo si están encendidos (AVISOS_AL_CLIENTE): si no salió, se mira el anterior.
 */
export async function correoAlCliente(pasos: Pick<Paso, "id" | "rama" | "estado">[], leer: (id: number) => ReturnType<typeof estadoCorreo>) {
  for (const p of pasos) {
    if (p.rama !== "contenido" || !["frenado", "publicado-con-avisos"].includes(p.estado)) continue;
    const correo = await leer(p.id);
    if (p.estado === "frenado" || correo === "sale" || correo === "falla") return correo;
  }
  return undefined;
}

/** Para programas fuera de la app (semáforo del móvil, ronda 6): leer y escribir en GitHub con el mismo token. */
export const pedirGitHub = (ruta: string) => pedir(ruta);
export const enviarGitHub = (ruta: string, metodo: "POST" | "PATCH", cuerpo: unknown) => enviar(ruta, metodo, cuerpo);
