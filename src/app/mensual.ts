// Idea 5 (segunda ronda), ampliada con la mejora 5 (2026-12-16): informe mensual para el cliente. Resume lo
// que pasó con su web en un mes a partir del historial del Guardián (GitHub Actions): lo que se publicó, lo
// que se frenó y por qué, lo que se arregló después y los avisos. Es lo que justifica la cuota de
// mantenimiento: ve que alguien cuida la web y cuántas veces se habría roto sin el Guardián.
import type { Paso } from "./github.js";

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const dia = (f: string) => `${f.slice(8, 10)}/${f.slice(5, 7)}`;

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
  if (frenados.length) l.push(`🛡️ **${frenados.length} ${frenados.length === 1 ? "vez" : "veces"} que la web se habría roto** y nadie que la visitó lo notó.`, "");

  // lo publicado, por campo (el último valor del mes)
  const cambiados = new Map<string, { fecha: string; despues: string }>();
  for (const p of [...publicados].sort((x, y) => x.fecha.localeCompare(y.fecha))) for (const c of p.resultado?.cambios ?? []) cambiados.set(c.campo, { fecha: p.fecha, despues: c.despues });
  if (cambiados.size) {
    l.push("## Lo que se publicó", "");
    for (const [campo, c] of [...cambiados].slice(0, 25)) l.push(`- ${dia(c.fecha)} · ${campo}: ${c.despues}`);
    if (cambiados.size > 25) l.push(`- … y ${cambiados.size - 25} cambios más`);
    l.push("");
  }
  const lista = arreglos(delMes);
  if (frenados.length) {
    l.push("## Lo que se frenó", "");
    for (const x of lista) l.push(`- ${dia(x.fecha)} · ${x.donde}: ${x.que}${x.arreglado ? ` (se corrigió el ${dia(x.arreglado)})` : " · **sin arreglar todavía**"}`);
    l.push("");
  }
  const hechos = lista.filter((x) => x.arreglado);
  if (hechos.length) {
    l.push("## Lo que se arregló", "");
    for (const x of hechos) l.push(`- ${x.donde}: frenado el ${dia(x.fecha)}, se corrigió el ${dia(x.arreglado!)} y ya está publicado.`);
    l.push("");
  }
  const leves = delMes.flatMap((p) => (p.resultado?.avisos ?? []).filter((x) => !x.grave).map((x) => ({ p, x })));
  if (leves.length) {
    l.push("## Avisos (se publicó, pero conviene mirarlo)", "");
    for (const { p, x } of leves) l.push(`- ${dia(p.fecha)} · ${x.donde}: ${x.que}`);
    l.push("");
  }
  return l.join("\n");
}
