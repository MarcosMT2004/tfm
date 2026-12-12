// Lectura de GitHub. La app solo escribe en una web proponiendo cambios con una pull request (al final).
// Usa la API REST con un token: GITHUB_TOKEN o GH_TOKEN, o el de la herramienta «gh» si está instalada.
// Sin token solo se pueden leer repositorios públicos, y GitHub limita a 60 consultas por hora.
//
// Lo que ya no puede cambiar (una ejecución terminada, su aviso) se guarda en datos/cache/ para no
// pedirlo otra vez; lo demás se guarda 1 minuto en memoria.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { avisoAResultado, avisoDelRegistro } from "./aviso.js";
import { leerZip } from "./zip.js";
import { ARCHIVO_VERSION, entradasDelArbol, type VersionGuardian } from "./instalar.js";
import type { EjecucionPublicar } from "./publicado.js";
import type { Resultado } from "../guardian/resultado.js";

// GITHUB_API solo se cambia en las pruebas, para hablar con un GitHub de mentira
const API = process.env.GITHUB_API ?? "https://api.github.com";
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

export class ErrorGitHub extends Error {
  constructor(public estado: number, mensaje: string) {
    super(mensaje);
  }
}

const memoria = new Map<string, { hasta: number; valor: unknown }>();

async function pedir(ruta: string, como: "json" | "binario" | "texto" = "json"): Promise<any> {
  const t = token();
  const r = await fetch(ruta.startsWith("http") ? ruta : API + ruta, {
    headers: { Accept: como === "json" ? "application/vnd.github+json" : "*/*", "User-Agent": "guardian-app", "X-GitHub-Api-Version": "2022-11-28", ...(t ? { Authorization: `Bearer ${t}` } : {}) },
    redirect: "follow",
  });
  if (!r.ok) throw new ErrorGitHub(r.status, `GitHub respondió ${r.status} a ${ruta}`);
  if (como === "binario") return Buffer.from(await r.arrayBuffer());
  if (como === "texto") return r.text();
  return r.json();
}

/** Igual que pedir(), pero guarda la respuesta en memoria un rato. */
async function pedirConCache(ruta: string, segundos = 60): Promise<any> {
  const c = memoria.get(ruta);
  if (c && c.hasta > Date.now()) return c.valor;
  const valor = await pedir(ruta);
  memoria.set(ruta, { hasta: Date.now() + segundos * 1000, valor });
  return valor;
}

export function vaciarCache() {
  memoria.clear();
}

/** Guarda el token en este ordenador y comprueba que GitHub lo acepta. Devuelve el usuario o un error. */
export async function guardarToken(t: string): Promise<{ usuario?: string; error?: string }> {
  t = t.trim();
  if (!/^(github_pat_|ghp_)[A-Za-z0-9_]{20,}$/.test(t)) return { error: "Eso no parece un token de GitHub: empieza por «github_pat_» o «ghp_»." };
  const r = await fetch(`${API}/user`, { headers: { Authorization: `Bearer ${t}`, "User-Agent": "guardian-app", Accept: "application/vnd.github+json" } }).catch(() => undefined);
  if (!r) return { error: "No se ha podido llegar a GitHub. Mira la conexión a internet." };
  if (r.status === 401) return { error: "GitHub dice que ese token no vale (puede que haya caducado o esté mal copiado)." };
  const usuario = r.ok ? ((await r.json()) as any).login : undefined;
  mkdirSync("datos", { recursive: true });
  writeFileSync(ARCHIVO_TOKEN, t + "\n", { mode: 0o600 });
  tokenGuardado = t;
  memoria.clear();
  return { usuario };
}

export function borrarToken() {
  if (existsSync(ARCHIVO_TOKEN)) writeFileSync(ARCHIVO_TOKEN, "");
  tokenGuardado = undefined;
  memoria.clear();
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
  estado: "en-curso" | "publicado" | "publicado-con-avisos" | "frenado" | "sin-cambios" | "sincronizado" | "agrupado" | "error";
  resultado?: Resultado;
  /** Por qué no hay aviso: GitHub falló al leerlo (se reintenta) o ya no está (borrado a los 90 días o Guardián antiguo). */
  sinAviso?: "error" | "no-guardado";
  segundos?: number;
}

/** Las últimas ejecuciones del Guardián en un repositorio. Las terminadas se completan con su aviso. */
export async function historial(repo: string, cuantas = 25): Promise<Paso[]> {
  const datos = await pedirConCache(`/repos/${repo}/actions/workflows/guardian.yml/runs?per_page=${cuantas}`, 30);
  return Promise.all((datos.workflow_runs as any[]).map((run) => paso(repo, run)));
}

const CACHE = "datos/cache";

async function paso(repo: string, run: any): Promise<Paso> {
  const base: Paso = {
    id: run.id,
    url: run.html_url,
    fecha: run.run_started_at ?? run.created_at,
    rama: run.head_branch,
    titulo: run.display_title ?? run.head_commit?.message?.split("\n")[0] ?? "",
    autor: run.head_commit?.author?.name ?? run.actor?.login ?? "",
    estado: "en-curso",
    segundos: run.updated_at && run.run_started_at ? Math.round((Date.parse(run.updated_at) - Date.parse(run.run_started_at)) / 1000) : undefined,
  };
  if (run.status !== "completed") return base;
  if (run.head_branch !== "contenido") return { ...base, estado: run.conclusion === "success" ? "sincronizado" : "error" };

  const archivo = join(CACHE, repo.replace("/", "__"), `${run.id}.json`);
  if (existsSync(archivo)) {
    const guardado = JSON.parse(readFileSync(archivo, "utf-8"));
    // los guardados antes del 12-12 sin aviso ni motivo se vuelven a leer (podían ser un fallo de GitHub o un «agrupado»)
    if (guardado.resultado || guardado.sinAviso || guardado.estado === "agrupado") return { ...base, ...guardado };
  }

  let resultado: Resultado | undefined;
  let agrupado = false;
  let fallo = false;
  try {
    resultado = await resultadoDelArtefacto(repo, run.id);
    if (!resultado) ({ resultado, agrupado } = await resultadoDelRegistro(repo, run.id));
  } catch {
    fallo = true; // GitHub no respondió: no se guarda, y la próxima vez se vuelve a intentar
  }
  // «agrupado»: el Guardián esperó, vio que el cliente había guardado algo más nuevo y lo revisó todo junto en la siguiente
  const estado: Paso["estado"] = agrupado ? "agrupado" : (resultado?.veredicto ?? (run.conclusion === "success" ? "publicado" : "error"));
  const sinAviso: Paso["sinAviso"] = fallo ? "error" : !resultado && !agrupado ? "no-guardado" : undefined;
  const extra = { estado, resultado, ...(sinAviso ? { sinAviso } : {}) };
  if (!fallo) {
    mkdirSync(join(CACHE, repo.replace("/", "__")), { recursive: true });
    writeFileSync(archivo, JSON.stringify(extra));
  }
  return { ...base, ...extra };
}

async function resultadoDelArtefacto(repo: string, id: number): Promise<Resultado | undefined> {
  const a = await pedir(`/repos/${repo}/actions/runs/${id}/artifacts`);
  const art = (a.artifacts as any[]).find((x) => x.name === "guardian" && !x.expired);
  if (!art) return undefined;
  const zip = leerZip(await pedir(`/repos/${repo}/actions/artifacts/${art.id}/zip`, "binario"));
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

async function enviar(ruta: string, metodo: "POST" | "PATCH", cuerpo: unknown): Promise<any> {
  const t = token();
  if (!t) throw new ErrorGitHub(401, "Hace falta un token de GitHub para proponer cambios");
  const r = await fetch(API + ruta, {
    method: metodo,
    headers: { Accept: "application/vnd.github+json", "User-Agent": "guardian-app", "X-GitHub-Api-Version": "2022-11-28", Authorization: `Bearer ${t}`, "Content-Type": "application/json" },
    body: JSON.stringify(cuerpo),
  });
  if (!r.ok) throw new ErrorGitHub(r.status, `GitHub respondió ${r.status} a ${metodo} ${ruta}: ${(await r.text()).slice(0, 200)}`);
  return r.json();
}

/** Un archivo de texto de la web (rama main), o undefined si no está. */
export async function leerArchivo(repo: string, ruta: string, rama = "main"): Promise<string | undefined> {
  try {
    const r = await pedirConCache(`/repos/${repo}/contents/${ruta}?ref=${rama}`, 300);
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
  o: { rama: string; titulo: string; cuerpo: string; archivos: Map<string, Buffer>; renovar?: string },
): Promise<string> {
  const base = (await pedir(`/repos/${repo}/git/ref/heads/main`)).object.sha as string;
  const commitBase = await pedir(`/repos/${repo}/git/commits/${base}`);
  const arbolBase = await pedir(`/repos/${repo}/git/trees/${commitBase.tree.sha}?recursive=1`);
  const remotos = (arbolBase.tree as any[]).filter((x) => x.type === "blob").map((x) => x.path as string);
  const arbol = [];
  for (const e of entradasDelArbol(o.archivos, remotos, o.renovar ?? "\0")) {
    if (!e.datos) arbol.push({ path: e.path, mode: e.mode, type: e.type, sha: null });
    else if (esTexto(e.datos)) arbol.push({ path: e.path, mode: e.mode, type: e.type, content: e.datos.toString("utf-8") });
    else arbol.push({ path: e.path, mode: e.mode, type: e.type, sha: (await enviar(`/repos/${repo}/git/blobs`, "POST", { content: e.datos.toString("base64"), encoding: "base64" })).sha });
  }
  const nuevoArbol = await enviar(`/repos/${repo}/git/trees`, "POST", { base_tree: commitBase.tree.sha, tree: arbol });
  if (nuevoArbol.sha === commitBase.tree.sha) throw new ErrorGitHub(200, "No hay nada que cambiar: la web ya tiene estos archivos");
  const commit = await enviar(`/repos/${repo}/git/commits`, "POST", { message: o.titulo, tree: nuevoArbol.sha, parents: [base] });
  try {
    await enviar(`/repos/${repo}/git/refs`, "POST", { ref: `refs/heads/${o.rama}`, sha: commit.sha });
  } catch (e) {
    // la rama ya existía (una propuesta anterior sin aceptar): se pone al día
    if (!(e instanceof ErrorGitHub && e.estado === 422)) throw e;
    await enviar(`/repos/${repo}/git/refs/heads/${o.rama}`, "PATCH", { sha: commit.sha, force: true });
  }
  memoria.clear();
  try {
    return (await enviar(`/repos/${repo}/pulls`, "POST", { title: o.titulo, head: o.rama, base: "main", body: o.cuerpo })).html_url;
  } catch (e) {
    if (!(e instanceof ErrorGitHub && e.estado === 422)) throw e;
    const [dueno] = repo.split("/");
    const abiertas = await pedir(`/repos/${repo}/pulls?head=${dueno}:${o.rama}&state=open`);
    if (abiertas[0]) return abiertas[0].html_url;
    throw e;
  }
}

/** Las últimas ejecuciones de un flujo de la web en main (idea 4: ¿se ha publicado?). */
export async function ejecucionesDe(repo: string, flujo: string): Promise<EjecucionPublicar[]> {
  const d = await pedirConCache(`/repos/${repo}/actions/workflows/${flujo}/runs?branch=main&per_page=10`, 30);
  return (d.workflow_runs as any[]).map((r) => ({ creada: r.created_at, status: r.status, conclusion: r.conclusion, url: r.html_url }));
}
