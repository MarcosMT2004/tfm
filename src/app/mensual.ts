// Idea 5 (segunda ronda): informe mensual para el cliente. Resume lo que pasó con su web en un mes a partir
// del historial del Guardián (GitHub Actions): cambios que hizo, cuántos se publicaron, cuáles se frenaron y
// por qué, y los avisos. Es lo que justifica la cuota de mantenimiento: ve que alguien cuida la web.
import type { Paso } from "./github.js";

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/** «2026-12» → informe en Markdown (se puede mandar por correo o enseñar en la app). */
export function informeMensual(web: string, mes: string, pasos: Paso[]): string {
  const [a, m] = mes.split("-").map(Number);
  const nombre = `${MESES[m - 1]} de ${a}`;
  const delMes = pasos.filter((p) => p.rama === "contenido" && p.fecha.startsWith(mes) && !["en-curso", "sin-cambios", "sincronizado", "agrupado"].includes(p.estado));
  const l = [`# Tu web en ${nombre}`, "", `${web}`, ""];
  if (!delMes.length) return [...l, "No has hecho cambios este mes. La web sigue como estaba y el Guardián está atento.", ""].join("\n");
  const publicados = delMes.filter((p) => p.estado.startsWith("publicado"));
  const frenados = delMes.filter((p) => p.estado === "frenado");
  l.push(`Este mes has hecho **${delMes.length}** cambios desde el panel: ${publicados.length} se publicaron y ${frenados.length} se ${frenados.length === 1 ? "frenó" : "frenaron"} antes de llegar a la web, para que no se viera rota.`, "");
  if (frenados.length) {
    l.push("## Lo que se frenó", "");
    for (const p of frenados) for (const a of p.resultado?.avisos.filter((x) => x.grave) ?? []) l.push(`- ${p.fecha.slice(8, 10)}/${p.fecha.slice(5, 7)} · ${a.donde}: ${a.que}`);
    l.push("");
  }
  const leves = delMes.flatMap((p) => (p.resultado?.avisos ?? []).filter((x) => !x.grave).map((x) => ({ p, x })));
  if (leves.length) {
    l.push("## Avisos (se publicó, pero conviene mirarlo)", "");
    for (const { p, x } of leves) l.push(`- ${p.fecha.slice(8, 10)}/${p.fecha.slice(5, 7)} · ${x.donde}: ${x.que}`);
    l.push("");
  }
  return l.join("\n");
}
