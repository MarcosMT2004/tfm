// Idea 4 (segunda ronda): índice de fragilidad. Una nota de 0 a 100: de cada 100 campos del panel, cuántos
// puede romper el cliente con un cambio que el panel le deja guardar. Sale del resumen del Cliente Torpe.
// Lo que la web frena sola («frenado»: no se publica) no cuenta, porque no llega roto a la web.
// Sirve para presupuestar el mantenimiento y para enseñar cómo baja con el panel propuesto.
import type { Resumen } from "./informe.js";

export interface Fragilidad {
  indice: number; // 0 = no se puede romper desde el panel; 100 = cualquier campo la rompe
  camposSensibles: number;
  campos: number;
  porRotura: Record<string, number>; // campos sensibles por tipo de rotura
}

export function fragilidad(r: Pick<Resumen, "campos" | "causas">): Fragilidad {
  const sensibles = new Set<string>();
  const porRotura: Record<string, number> = {};
  for (const c of r.causas) {
    if (!c.realista || c.rotura === "frenado") continue;
    const campos = c.camposRealistas ?? c.campos;
    campos.forEach((x: string) => sensibles.add(x));
    porRotura[c.rotura] = (porRotura[c.rotura] ?? 0) + campos.length;
  }
  return { indice: r.campos ? Math.round((100 * sensibles.size) / r.campos) : 0, camposSensibles: sensibles.size, campos: r.campos, porRotura };
}

/** La frase para la app: «Fragilidad 31 de 100 (0 con el panel propuesto)». */
export function textoFragilidad(r: Pick<Resumen, "campos" | "causas">, conReglas?: Pick<Resumen, "campos" | "causas">): string {
  return `Fragilidad ${fragilidad(r).indice} de 100` + (conReglas ? ` (${fragilidad(conReglas).indice} con el panel propuesto)` : "");
}
