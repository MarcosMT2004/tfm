// Dónde quedan las revisiones: un archivo por web y día, solo en este ordenador (dicen qué le falla a la web de un
// cliente: ni a GitHub ni a ningún sitio público). Con ellas se sabe qué es nuevo y cuándo toca la siguiente.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { Web } from "../app/registro.js";
import type { Revision } from "./evaluar.js";
import type { RevisionDeWeb } from "./informe.js";

export const REVISIONES = join("resultados", "revisiones");
const CALLADOS = join("datos", "revision-callados.json");

/** Solo las de Marcos o de un cliente y con dirección: probar rutas privadas en webs de otros no se hace. */
export const revisables = (webs: Web[]) => webs.filter((w): w is Web & { url: string } => w.tipo === "cliente" && !!w.url);

export const diaEnMadrid = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "Europe/Madrid" });

/** Las revisiones de una web, de la más nueva a la más vieja. */
export function revisionesDe(id: string, carpeta = REVISIONES): Revision[] {
  const suya = join(carpeta, id);
  if (!existsSync(suya)) return [];
  return readdirSync(suya).filter((f) => /^\d{4}-\d\d-\d\d\.json$/.test(f)).sort().reverse().flatMap((f) => {
    try {
      return [JSON.parse(readFileSync(join(suya, f), "utf-8")) as Revision];
    } catch {
      return []; // un archivo a medio escribir no impide ver los demás
    }
  });
}

/** La última de otro día: si se repite el mismo día, se compara con la de la semana anterior y no consigo misma. */
export const anterior = (id: string, dia: string, carpeta = REVISIONES) => revisionesDe(id, carpeta).find((r) => diaEnMadrid(r.fecha) < dia);

export function guardarRevision(id: string, r: Revision, carpeta = REVISIONES) {
  mkdirSync(join(carpeta, id), { recursive: true });
  writeFileSync(join(carpeta, id, `${diaEnMadrid(r.fecha)}.json`), JSON.stringify(r, null, 2));
}

export const leerCallados = (archivo = CALLADOS): Record<string, string[]> => (existsSync(archivo) ? JSON.parse(readFileSync(archivo, "utf-8")) : {});
/** «Ya lo sé»: deja de contar como fallo. Pulsado otra vez, vuelve a contar. */
export function cambiarCallado(id: string, clave: string, archivo = CALLADOS) {
  const todos = leerCallados(archivo);
  const suyos = new Set(todos[id] ?? []);
  if (!suyos.delete(clave)) suyos.add(clave);
  mkdirSync(dirname(archivo), { recursive: true });
  writeFileSync(archivo, JSON.stringify({ ...todos, [id]: [...suyos] }, null, 2) + "\n");
}

/** La última revisión de cada web, con la anterior y lo que Marcos ya sabe. */
export function ultimas(webs: Web[], carpeta = REVISIONES, archivo = CALLADOS): (RevisionDeWeb & { id: string })[] {
  const callados = leerCallados(archivo);
  return revisables(webs).flatMap((w) => {
    const ahora = revisionesDe(w.id, carpeta)[0];
    return ahora ? [{ id: w.id, nombre: w.nombre, ahora, antes: anterior(w.id, diaEnMadrid(ahora.fecha), carpeta), callados: callados[w.id] ?? [] }] : [];
  });
}
