// Leer de GitHub lo de cada web: su estado, sus archivos y sus versiones, y la vigilancia diaria. La app habla con GitHub
// siempre a través de este archivo; por dentro son cuatro:
//   github.ts             leer una web y la vigilancia (aquí)
//   github-conexion.ts    la clave, las preguntas y lo que se recuerda
//   github-historial.ts   los cambios que pasaron por el Guardián
//   github-propuestas.ts  escribir: siempre con una pull request
import { execFileSync } from "node:child_process";
import type { Vigilancia } from "../vigilar/vigilar.js";
import { caducidadDelToken, conMemoria, enDireccion, ErrorGitHub, pedir, pedirConCache } from "./github-conexion.js";
import { zipDelArtefacto } from "./github-historial.js";
import { ARCHIVO_VERSION, type VersionGuardian } from "./instalar.js";
import type { EjecucionPublicar } from "./publicado.js";
import { problemasDelVigilante, type ProblemaVigilante } from "./vigilante.js";

export { ARCHIVO_TOKEN, token, SIN_CONEXION, ErrorGitHub, falloDeGitHub, modoSinInternet, conMemoria, pedirConCache, edadDeLoServido, releer, guardarToken, pedirGitHub, enviarGitHub } from "./github-conexion.js";
export { vaciarCache, type Paso, historial, imagenDelArtefacto, arregloDeEjecucion, correoDeLosPasos, correoDeLosTrabajos, estadoCorreo, correoAlCliente } from "./github-historial.js";
export { lanzarFlujo, ramasViejas, borrarRamasViejas, abrirPullRequest, actualizacionesAbiertas, propuestaAbierta, type Propuesta, propuestasDeLaApp, leerPropuesta, archivosDePropuesta, aceptarPropuesta, descartarPropuesta } from "./github-propuestas.js";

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
  ramaPublicado?: boolean; // la web publica solo lo revisado (plantillas/publicado.yml)
  /** Versión de la herramienta que lleva la web (.guardian/version.json); null si no la apunta. */
  version?: VersionGuardian | null;
  /** La dirección de la web publicada, si está puesta en GitHub («Website» del repositorio). */
  web?: string;
}

export async function estadoRepo(repo: string): Promise<EstadoRepo> {
  const r = await pedirConCache(`/repos/${repo}`, 300);
  const [guardianInstalado, ramaContenido, ramaPublicado] = await Promise.all([existe(`/repos/${repo}/contents/.github/workflows/guardian.yml?ref=main`), existe(`/repos/${repo}/branches/contenido`), existe(`/repos/${repo}/branches/publicado`)]);
  let version: VersionGuardian | null | undefined;
  if (guardianInstalado) {
    const v = await leerArchivo(repo, ARCHIVO_VERSION).catch(() => undefined);
    version = v ? JSON.parse(v) : null;
  }
  return { repo, url: r.html_url, privado: r.private, ramaPrincipal: r.default_branch, guardianInstalado, ramaContenido, ramaPublicado, version, web: r.homepage || undefined };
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

/** El repositorio de esta herramienta, sacado de git. Quien la tenga descargada en una carpeta suelta no tiene ninguno. */
export function repoPropio(): string | undefined {
  try {
    const url = execFileSync("git", ["remote", "get-url", "origin"], { encoding: "utf-8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    return url.match(/([\w.-]+\/[\w.-]+?)(\.git)?$/)?.[1];
  } catch {
    return undefined;
  }
}

/** Dónde corre la vigilancia diaria de las webs publicadas (segunda tanda, mejora 3): en el repositorio de la app, si lo tiene. */
export const REPO_VIGILANCIA = process.env.GUARDIAN_REPO_VIGILANCIA ?? repoPropio();
export interface InformeVigilancia {
  fecha: string;
  url: string; // la ejecución en GitHub
  webs: Vigilancia[];
}

/** La última vigilancia terminada (o undefined si todavía no ha corrido ninguna). */
export async function ultimaVigilancia(repo = REPO_VIGILANCIA): Promise<InformeVigilancia | undefined> {
  if (!repo) return undefined;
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

/** La carpeta donde queda la web ya hecha, la que se publica (lo dice su .guardian.json). */
export async function carpetaPublicada(repo: string): Promise<string> {
  return JSON.parse((await leerArchivo(repo, ".guardian.json", "main", true)) ?? "{}").salida ?? ".";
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
  const [flujo, vigilancia] = await Promise.all([REPO_VIGILANCIA ? estadoFlujo(REPO_VIGILANCIA, "vigilar.yml").catch(() => undefined) : undefined, ultimaVigilancia().catch(() => undefined)]);
  const caducaToken = caducidadDelToken();
  if (!flujo && !vigilancia && !caducaToken) return [];
  return problemasDelVigilante({ ahora, vigilancia, flujoVigilar: flujo?.estado, caducaToken, urlFlujo: flujo?.url });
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
