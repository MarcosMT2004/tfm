// Las cifras del TFM que salen en más de una pantalla (Resultados y Cómo funciona): cuánto quitan las reglas del panel y
// cuántos casos de prueba acierta el Guardián.
import { existsSync, readFileSync } from "node:fs";
import type { EstadoWeb } from "./estado.js";

/** Las webs probadas dos veces, sin las reglas y con ellas: los fallos de cada vez y cuántos menos son (en %). */
export function mejoraConReglas(estados: EstadoWeb[]) {
  const medidas = estados.filter((e) => e.resumen && e.conReglas);
  const hoy = medidas.reduce((n, e) => n + e.resumen!.rompenRealistas, 0);
  const luego = medidas.reduce((n, e) => n + e.conReglas!.rompenRealistas, 0);
  return { medidas, hoy, luego, evita: hoy ? Math.round((1 - luego / hoy) * 100) : 0 };
}

/** Los casos de prueba del Guardián (la tabla de resultados/guardian/README.md): cuántos acierta de cuántos. */
export function casosGuardian(): { filas: string[][]; aciertos: number; total: number } {
  const f = "resultados/guardian/README.md";
  const tabla = existsSync(f) ? readFileSync(f, "utf-8").split("\n").filter((l) => l.startsWith("|")) : [];
  const filas = tabla.slice(2).map((l) => l.split("|").slice(1, -1).map((c) => c.trim())); // sin la cabecera
  return { filas, aciertos: filas.filter((x) => x[4] === "✅").length, total: filas.length };
}
