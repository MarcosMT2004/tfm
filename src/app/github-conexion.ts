// Hablar con GitHub: la clave, las preguntas y lo que se recuerda para no repetirlas. Lo demás (github-*.ts) pasa por aquí.
// Usa la API REST con un token: GITHUB_TOKEN o GH_TOKEN, o el de la herramienta «gh» si está instalada.
// Sin token solo se pueden leer repositorios públicos, y GitHub limita a 60 consultas por hora.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { cifrar, descifrar } from "./cifrar.js";
import { fechaCaducidadToken } from "./vigilante.js";

// GITHUB_API solo se cambia en las pruebas, para hablar con un GitHub de mentira
const API = process.env.GITHUB_API ?? "https://api.github.com";
/** Cuánto se espera a GitHub. Sin límite, una conexión colgada dejaría la pantalla cargando para siempre. */
const ESPERA = Number(process.env.GITHUB_ESPERA ?? 20_000);
let tokenGuardado: string | null | undefined;

/** Donde la pantalla «Token de GitHub» guarda el token. No se sube a GitHub (.gitignore). */
export const ARCHIVO_TOKEN = join("datos", "token-github.txt");

function tokenDelDisco(): string {
  try {
    return existsSync(ARCHIVO_TOKEN) ? descifrar(readFileSync(ARCHIVO_TOKEN, "utf-8")).trim() : "";
  } catch {
    return ""; // la cifró otro usuario de Windows: se pide conectar otra vez
  }
}

export function token(): string | null {
  if (tokenGuardado !== undefined) return tokenGuardado;
  tokenGuardado = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || tokenDelDisco() || null;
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
export const CACHE_DIR = "datos/cache";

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

export async function pedir(ruta: string, como: "json" | "binario" | "texto" = "json", conMarca = false): Promise<any> {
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
export function olvidarLoLeido(repo?: string) {
  cargarMemoria();
  for (const m of [memoria, fallos]) for (const k of [...m.keys()]) if (!repo || k.includes(repo)) m.delete(k);
  guardarMemoria();
}

export function olvidarTodo() {
  memoria.clear();
  fallos.clear();
  masViejo = 0;
  escribirMemoria();
}

/** Guarda el token en este ordenador y comprueba que GitHub lo acepta. Devuelve el usuario o un error. */
export async function guardarToken(t: string): Promise<{ usuario?: string; error?: string }> {
  t = t.trim();
  if (!/^(github_pat_|ghp_)[A-Za-z0-9_]{20,}$/.test(t)) return { error: "Eso no parece una clave de GitHub: empieza por «github_pat_» o «ghp_»." };
  const r = await fetch(`${API}/user`, { headers: { Authorization: `Bearer ${t}`, "User-Agent": "guardian-app", Accept: "application/vnd.github+json" }, signal: AbortSignal.timeout(ESPERA) }).catch(() => undefined);
  if (!r) return { error: "No se ha podido llegar a GitHub. Mira la conexión a internet." };
  if (r.status === 401) return { error: "GitHub dice que esa clave no vale (puede que haya caducado o esté mal copiada)." };
  const usuario = r.ok ? ((await r.json()) as any).login : undefined;
  mkdirSync("datos", { recursive: true });
  writeFileSync(ARCHIVO_TOKEN, cifrar(t + "\n"), { mode: 0o600 });
  tokenGuardado = t;
  marcas.clear(); // con otra clave se puede ver otra cosa
  ultimoFallo = undefined;
  olvidarLoLeido();
  return { usuario };
}

export async function enviar(ruta: string, metodo: "POST" | "PATCH" | "PUT" | "DELETE", cuerpo?: unknown): Promise<any> {
  if (sinInternet) throw new ErrorGitHub(0, "Modo sin internet: no se puede proponer nada a GitHub");
  const t = token();
  if (!t) throw new ErrorGitHub(401, "Hace falta conectar GitHub para proponer cambios");
  const r = await llamar(ruta, {
    method: metodo,
    headers: { Accept: "application/vnd.github+json", "User-Agent": "guardian-app", "X-GitHub-Api-Version": "2022-11-28", Authorization: `Bearer ${t}`, "Content-Type": "application/json" },
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  });
  return r.status === 204 ? {} : r.json();
}

/** La ruta de un archivo dentro de una dirección: un nombre con «#», «?» o tildes también vale. */
export const enDireccion = (ruta: string) => ruta.split("/").map(encodeURIComponent).join("/");

/** Para programas fuera de la app (semáforo del móvil, ronda 6): leer y escribir en GitHub con el mismo token. */
export const pedirGitHub = (ruta: string) => pedir(ruta);
export const enviarGitHub = (ruta: string, metodo: "POST" | "PATCH", cuerpo: unknown) => enviar(ruta, metodo, cuerpo);
