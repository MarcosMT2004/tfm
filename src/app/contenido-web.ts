// Ronda 8: leer de GitHub los archivos de una web sin copiarla entera (la de Víctor pesa 300 MB, casi todo
// fotos). Se pide la lista de archivos y después solo los que hacen falta.
import { leerArchivo, pedirConCache, pedirGitHub } from "./github.js";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { textoDelPanel } from "../cliente-torpe/panel.js";
import type { ConfigWeb } from "../cliente-torpe/config.js";

export interface ArchivoDelRepo {
  ruta: string;
  bytes: number;
  sha: string;
}

/** Todos los archivos de una rama, con lo que pesan. */
export async function listaDeArchivos(repo: string, rama: string, fresco = false): Promise<ArchivoDelRepo[]> {
  const camino = `/repos/${repo}/git/trees/${rama}?recursive=1`;
  const r = fresco ? await pedirGitHub(camino) : await pedirConCache(camino, 60);
  return (r.tree as any[]).filter((x) => x.type === "blob").map((x) => ({ ruta: x.path, bytes: x.size ?? 0, sha: x.sha }));
}

/** El texto de varios archivos, de ocho en ocho para que GitHub no se queje. */
export async function leerVarios(repo: string, rutas: string[], rama: string, fresco = false): Promise<Map<string, string>> {
  const salida = new Map<string, string>();
  for (let i = 0; i < rutas.length; i += 8)
    await Promise.all(
      rutas.slice(i, i + 8).map(async (ruta) => {
        const texto = await leerArchivo(repo, ruta.split("/").map(encodeURIComponent).join("/"), rama, fresco);
        if (texto !== undefined) salida.set(ruta, texto);
      }),
    );
  return new Map([...salida].sort(([a], [b]) => a.localeCompare(b)));
}

const limpia = (p: string) => String(p ?? "").replace(/^\/+|\/+$/g, "");

/** Qué archivos edita el panel: cada «file» y las entradas de cada colección. */
export function archivosDeContenido(panel: any, rutas: string[]): string[] {
  const salida = new Set<string>();
  for (const e of panel?.content ?? []) {
    const base = limpia(e.path);
    if (e.type === "file" && rutas.includes(base)) salida.add(base);
    if (e.type === "collection") for (const r of rutas) if (r.startsWith(`${base}/`) && !r.slice(base.length + 1).includes("/") && /\.(md|mdx|json|ya?ml)$/.test(r)) salida.add(r);
  }
  return [...salida].sort();
}

export interface CopiaDelContenido {
  /** Carpeta de este ordenador con el panel, su configuración y los archivos de datos (sin fotos ni código). */
  carpeta: string;
  archivos: ArchivoDelRepo[]; // todos los del repositorio, también los que no se han bajado
  config: Partial<ConfigWeb>;
}

let lecturas = 0;

/**
 * Baja lo que edita el cliente (rama «contenido», que es lo último que ha guardado) a una carpeta, para usar
 * con ella las mismas funciones que usa el Guardián: leer el panel, sus campos y sus textos. `fresco`: sin usar
 * lo guardado de hace un momento; hace falta para proponer un cambio, o se desharía lo que el cliente acaba de guardar.
 */
export async function bajarContenido(repo: string, rama = "contenido", fresco = false): Promise<CopiaDelContenido> {
  const archivos = await listaDeArchivos(repo, rama, fresco);
  const rutas = archivos.map((a) => a.ruta);
  if (!rutas.includes(".pages.yml")) throw new Error("Esta web no tiene panel (.pages.yml).");
  const base = await leerVarios(repo, [".pages.yml", ".guardian.json"].filter((r) => rutas.includes(r)), rama, fresco);
  const textos = await leerVarios(repo, archivosDeContenido(textoDelPanel(base.get(".pages.yml")!), rutas), rama, fresco);
  const carpeta = join("datos", "cache", "contenido", `${repo.replace("/", "__")}-${lecturas++ % 4}`); // dos lecturas a la vez no se pisan
  rmSync(carpeta, { recursive: true, force: true });
  for (const [ruta, texto] of [...base, ...textos]) {
    mkdirSync(dirname(join(carpeta, ruta)), { recursive: true });
    writeFileSync(join(carpeta, ruta), texto);
  }
  return { carpeta, archivos, config: JSON.parse(base.get(".guardian.json") ?? "{}") };
}
