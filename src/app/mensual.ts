// Idea 5 (segunda ronda), ampliada con la mejora 5 (2026-12-16): informe mensual para el cliente. Resume lo
// que pasó con su web en un mes a partir del historial del Guardián (GitHub Actions): lo que se publicó, lo
// que se frenó y por qué, lo que se arregló después y los avisos. Es lo que justifica la cuota de
// mantenimiento: ve que alguien cuida la web y cuántas veces se habría roto sin el Guardián.
import type { Paso } from "./github.js";

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
/** «2026-12-01», el día que era en España: GitHub da la hora de Greenwich, y de noche no es el mismo día (ni el mismo mes). */
export const diaAqui = (iso: string | Date) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "Europe/Madrid" });
const dia = (iso: string) => diaAqui(iso).slice(5).split("-").reverse().join("/");

/** Un aviso grave de un frenado y, si lo hay, el cambio publicado más tarde que tocó el mismo campo. */
export function arreglos(delMes: Paso[]): { fecha: string; donde: string; que: string; arreglado?: string }[] {
  const orden = [...delMes].sort((a, b) => a.fecha.localeCompare(b.fecha));
  const salida: { fecha: string; donde: string; que: string; arreglado?: string }[] = [];
  for (const [i, p] of orden.entries()) {
    if (p.estado !== "frenado") continue;
    for (const a of p.resultado?.avisos.filter((x) => x.grave) ?? []) {
      // se arregló si después se publicó un cambio en ese campo (o, si el aviso es general, cualquier cambio)
      const luego = orden.slice(i + 1).find((q) => q.estado.startsWith("publicado") && (q.resultado?.cambios ?? []).some((c) => c.campo === a.donde || !p.resultado?.cambios.some((x) => x.campo === a.donde)));
      salida.push({ fecha: p.fecha, donde: a.donde, que: a.que, arreglado: luego?.fecha });
    }
  }
  return salida;
}

export const nombreDelMes = (mes: string) => `${MESES[Number(mes.slice(5)) - 1]} de ${mes.slice(0, 4)}`;

/** Los cambios del cliente en ese mes que llegaron a algo: se publicaron o se frenaron. */
const cambiosDelMes = (mes: string, pasos: Paso[]) => pasos.filter((p) => p.rama === "contenido" && diaAqui(p.fecha).startsWith(mes) && !["en-curso", "sin-cambios", "sincronizado", "agrupado"].includes(p.estado));
const cuantos = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

export interface Cifra {
  n: number;
  que: string;
}
/** Lo del mes en tres números, para la cabecera del PDF. Un mes sin cambios no lleva ninguno. */
export function cifrasDelMes(mes: string, pasos: Paso[]): Cifra[] {
  const delMes = cambiosDelMes(mes, pasos);
  if (!delMes.length) return [];
  const publicados = delMes.filter((p) => p.estado.startsWith("publicado")).length;
  const frenados = delMes.filter((p) => p.estado === "frenado").length;
  const pendientes = new Set(arreglos(delMes).filter((x) => !x.arreglado).map((x) => x.donde)).size;
  return [
    { n: publicados, que: publicados === 1 ? "cambio publicado" : "cambios publicados" },
    { n: frenados, que: frenados === 1 ? "frenado antes de romper la web" : "frenados antes de romper la web" },
    ...(frenados ? [{ n: pendientes, que: pendientes === 1 ? "cosa por corregir" : "cosas por corregir" }] : []),
  ];
}

/** «2026-12» → informe en Markdown (se puede mandar por correo o enseñar en la app). */
export function informeMensual(web: string, mes: string, pasos: Paso[]): string {
  const delMes = cambiosDelMes(mes, pasos);
  const l = [`# Tu web en ${nombreDelMes(mes)}`, "", `${web}`, ""];
  if (!delMes.length) return [...l, "No has hecho cambios este mes. La web sigue como estaba y el Guardián está atento.", ""].join("\n");
  const publicados = delMes.filter((p) => p.estado.startsWith("publicado"));
  const frenados = delMes.filter((p) => p.estado === "frenado");
  const de = (estado: Paso["estado"]) => delMes.filter((p) => p.estado === estado).length;
  const partes = [
    cuantos(publicados.length, "se publicó", "se publicaron"),
    `${cuantos(frenados.length, "se frenó", "se frenaron")} antes de llegar a la web`,
    // estos casi nunca salen, pero sin ellos la suma no cuadraría
    ...(de("esperando") ? [cuantos(de("esperando"), "espera el visto bueno", "esperan el visto bueno")] : []),
    ...(de("error") ? [cuantos(de("error"), "no se pudo revisar", "no se pudieron revisar")] : []),
  ];
  l.push(`Este mes has hecho **${delMes.length}** ${delMes.length === 1 ? "cambio" : "cambios"} desde el panel: ${partes.slice(0, -1).join(", ")} y ${partes.at(-1)}.`, "");
  if (frenados.length) l.push(`**${cuantos(frenados.length, "vez", "veces")} que la web se habría roto** y nadie que la visitó lo notó.`, "");

  // lo publicado, por campo (el último valor del mes)
  const cambiados = new Map<string, { fecha: string; despues: string }>();
  for (const p of [...publicados].sort((x, y) => x.fecha.localeCompare(y.fecha))) for (const c of p.resultado?.cambios ?? []) cambiados.set(c.campo, { fecha: p.fecha, despues: c.despues });
  if (cambiados.size) {
    l.push("## Lo que se publicó", "");
    for (const [campo, c] of [...cambiados].slice(0, 25)) l.push(`- ${dia(c.fecha)} · ${campo}: ${c.despues}`);
    if (cambiados.size > 25) l.push(`- … y ${cuantos(cambiados.size - 25, "cambio", "cambios")} más`);
    l.push("");
  }
  const lista = arreglos(delMes);
  if (frenados.length) {
    l.push("## Lo que se frenó", "");
    for (const x of lista) l.push(`- ${dia(x.fecha)} · ${x.donde}: ${x.que}${x.arreglado ? ` · se corrigió el ${dia(x.arreglado)}` : " · **sin arreglar todavía**"}`);
    l.push("");
  }
  const leves = delMes.flatMap((p) => (p.resultado?.avisos ?? []).filter((x) => !x.grave).map((x) => ({ p, x })));
  if (leves.length) {
    l.push("## Se publicó, pero conviene mirarlo", "");
    for (const { p, x } of leves) l.push(`- ${dia(p.fecha)} · ${x.donde}: ${x.que}`);
    l.push("");
  }
  return l.join("\n");
}
