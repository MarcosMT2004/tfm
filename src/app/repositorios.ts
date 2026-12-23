// Los repositorios de GitHub que ve el token y que son webs con panel (24-12): para añadirlas de una lista, sin copiar
// direcciones a mano. Solo se lee.
import { leerArchivo, pedirConCache } from "./github.js";

export interface RepoPorAnadir {
  repo: string;
  nombre: string;
}

const MAXIMO = 60; // los últimos que se han tocado; mirar cientos tardaría y gastaría preguntas a GitHub

/** «WebVictorCorts» → «Victor Corts». Se puede cambiar antes de añadirla. */
export function nombreBonito(repo: string): string {
  const palabras = repo.replace(/([a-záéíóúñ])([A-Z])/g, "$1 $2").split(/[\s_-]+/).filter(Boolean);
  if (palabras.length > 1 && /^web$/i.test(palabras[0])) palabras.shift();
  return palabras.map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(" ");
}

export async function repositoriosPorAnadir(yaEstan: string[]): Promise<{ conPanel: RepoPorAnadir[]; sinPanel: number }> {
  const puestas = new Set(yaEstan.map((r) => r.toLowerCase()));
  const todos = (await pedirConCache("/user/repos?per_page=100&sort=pushed", 120)) as any[];
  const faltan = todos.filter((r) => !r.archived && !puestas.has(r.full_name.toLowerCase())).slice(0, MAXIMO);
  // la señal de que es una web con panel es su .pages.yml; si uno no se puede leer, cuenta como que no lo tiene
  const panel = await Promise.all(faltan.map((r) => leerArchivo(r.full_name, ".pages.yml", r.default_branch).catch(() => undefined)));
  const conPanel = faltan.filter((_, i) => panel[i] !== undefined).map((r) => ({ repo: r.full_name as string, nombre: nombreBonito(r.full_name.split("/")[1]) }));
  return { conPanel, sinPanel: faltan.length - conPanel.length };
}
