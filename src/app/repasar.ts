// Idea 3 de la ronda 4: «Repasar mi último cambio». Copia la web tal como está hoy en GitHub, le pasa el
// Cliente Torpe y la compara con la pasada que se hizo al prepararla. Si un campo aguanta menos que antes,
// sale en la ficha de la web y en «Pendiente».
import { existsSync, readFileSync, rmSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { enCurso, lanzar, type Paso, type Tarea } from "./tareas.js";
import type { Web } from "./registro.js";
import type { Comparacion } from "../cliente-torpe/regresion.js";

export const archivoRegresion = (w: Web) => join(w.resultados ?? `resultados/${w.id}`, "regresion.json");

export function leerRegresion(w: Web): (Comparacion & { cuando: string }) | undefined {
  const f = archivoRegresion(w);
  return existsSync(f) ? { ...JSON.parse(readFileSync(f, "utf-8")), cuando: statSync(f).mtime.toISOString() } : undefined;
}

export function repasar(w: Web): { tarea?: Tarea; error?: string } {
  if (!w.repo || !w.config || !w.resultados) return { error: "Para repasar hace falta que la web tenga repositorio y que se haya preparado antes (Añadir web)." };
  if (enCurso(w.id)) return { error: "Esa web ya se está revisando. Espera a que termine." };
  const nombre = `${w.id}-hoy`;
  const copia = `webs-de-prueba/${nombre}`;
  rmSync(copia, { recursive: true, force: true });
  const tsx = [resolve("node_modules/tsx/dist/cli.mjs")];
  const pasos: Paso[] = [
    { titulo: "Copiar la web de hoy", orden: process.execPath, args: [resolve("src/app/clonar.mjs"), w.repo, copia], conToken: true },
    { titulo: "Instalar lo que necesita la web", orden: process.execPath, args: [resolve("src/app/instalar-dependencias.mjs"), copia] },
    { titulo: "Cliente Torpe", orden: process.execPath, args: [...tsx, "src/cliente-torpe/main.ts", "--web", w.config, "--copia", copia, "--nombre", nombre] },
    { titulo: "Comparar con la pasada anterior", orden: process.execPath, args: [...tsx, "src/cliente-torpe/regresion.ts", "--antes", w.resultados, "--despues", `resultados/${nombre}`, "--json", archivoRegresion(w)] },
  ];
  return { tarea: lanzar({ titulo: `Repasar ${w.nombre}`, webId: w.id, pasos }) };
}
