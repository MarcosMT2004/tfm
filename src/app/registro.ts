// Las webs que lleva la app, en datos/webs.json. Un archivo sencillo en vez de una base de datos: cabe
// en el repositorio, se lee a simple vista y, cuando haya clientes, se cambia por una base de datos
// sin tocar las pantallas (solo estas funciones).
import { existsSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { guardarJson, leerJson } from "./guardar.js";

export type TipoWeb = "cliente" | "prueba" | "ajena";

export interface Web {
  id: string;
  nombre: string;
  tipo: TipoWeb;
  /** «dueño/nombre» en GitHub. */
  repo?: string;
  /** Configuración del Cliente Torpe y del Guardián (webs/*.json). */
  config?: string;
  /** Carpeta con informe.md, resumen.json y reglas/ (la deja el Cliente Torpe o «preparar»). */
  resultados?: string;
  /** Copia local en webs-de-prueba/ (para pruebas). */
  copia?: string;
  nota?: string;
  anadida?: string;
  /** Dirección de la web publicada (si no, se usa la que tenga puesta el repositorio en GitHub). */
  url?: string;
}

const ARCHIVO = "datos/webs.json";

export function leerWebs(archivo = ARCHIVO): Web[] {
  return leerJson(archivo, { webs: [] }).webs;
}

/** La configuración de la web (.guardian.json) que hay en este ordenador. Si falta o está mal escrita, como si no tuviera nada puesto: ninguna pantalla se cae por eso. */
export function configDe(web: Pick<Web, "config">): any {
  try {
    return web.config && existsSync(web.config) ? JSON.parse(readFileSync(web.config, "utf-8")) : {};
  } catch {
    return {};
  }
}

export function buscarWeb(id: string, archivo = ARCHIVO): Web | undefined {
  return leerWebs(archivo).find((w) => w.id === id);
}

export function guardarWeb(web: Web, archivo = ARCHIVO) {
  const webs = leerWebs(archivo);
  const i = webs.findIndex((w) => w.id === web.id);
  if (i >= 0) webs[i] = { ...webs[i], ...web };
  else webs.push(web);
  guardarJson(archivo, { webs });
}

/** Un identificador corto y legible a partir del nombre: «Web de Ana» → «web-de-ana». */
export function idDesde(texto: string, ocupados: string[] = []): string {
  const base =
    texto
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40) || "web";
  let id = base;
  for (let n = 2; ocupados.includes(id); n++) id = `${base}-${n}`;
  return id;
}

/** Acepta «dueño/nombre», «https://github.com/dueño/nombre(.git)» o «git@github.com:dueño/nombre.git». */
export function repoDesde(texto: string): string | undefined {
  const t = texto.trim();
  const m = t.match(/^(?:https?:\/\/github\.com\/|git@github\.com:)?([A-Za-z0-9-]+)\/([A-Za-z0-9._-]+?)(?:\.git)?\/?$/);
  return m ? `${m[1]}/${m[2]}` : undefined;
}

/** Lo que se ha escrito en «carpeta o repositorio»: una de las dos cosas, o ninguna si no se entiende. */
export function leerOrigen(texto: string): { local?: string; repo?: string } {
  return existsSync(texto) && statSync(texto).isDirectory() ? { local: resolve(texto) } : { repo: repoDesde(texto) };
}
