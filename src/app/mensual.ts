// Idea 5 (segunda ronda), ampliada con la mejora 5 (2026-12-16): informe mensual para el cliente. Resume lo
// que pasó con su web en un mes a partir del historial del Guardián (GitHub Actions): lo que se publicó, lo
// que se frenó y por qué, lo que se arregló después y los avisos. Es lo que justifica la cuota de
// mantenimiento: ve que alguien cuida la web y cuántas veces se habría roto sin el Guardián.
import type { Paso } from "./github.js";

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
/** «2026-12-01», el día que era en España: GitHub da la hora de Greenwich, y de noche no es el mismo día (ni el mismo mes). */
export const diaAqui = (iso: string | Date) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "Europe/Madrid" });
const dia = (iso: string) => diaAqui(iso).slice(5).split("-").reverse().join("/");

type AvisoVisto = NonNullable<Paso["resultado"]>["avisos"][number];
/** Las revisiones de lo que guarda el cliente, de la más vieja a la más nueva. También cuando deshace («sin-cambios»). */
const revisadas = (pasos: Paso[]) => pasos.filter((p) => p.rama === "contenido" && !["en-curso", "sincronizado", "agrupado"].includes(p.estado)).sort((a, b) => a.fecha.localeCompare(b.fecha));

/**
 * Los avisos que trae cada revisión, sin los que arrastra. Mientras un cambio frenado no se corrige, todo lo que se
 * guarda detrás se frena también y con el mismo aviso: es un solo tropiezo (mes simulado del 23-12: 7 salían como 33).
 */
export function avisosNuevos(pasos: Paso[]): Map<Paso, AvisoVisto[]> {
  const clave = (a: AvisoVisto) => `${a.donde}: ${a.que}`;
  let vistos = new Set<string>(); // desde la última vez que algo salió bien
  return new Map(revisadas(pasos).map((p) => {
    const avisos = p.resultado?.avisos ?? [];
    const nuevos = avisos.filter((a) => !vistos.has(clave(a)));
    vistos = new Set(p.estado === "frenado" ? [...vistos, ...avisos.map(clave)] : []);
    return [p, nuevos];
  }));
}

/** Frenado por algo suyo, y no solo por estar detrás de otro. Si no se pudo leer el aviso, cuenta. */
const porLoSuyo = (nuevos: Map<Paso, AvisoVisto[]>) => (p: Paso) => p.estado === "frenado" && (!p.resultado?.avisos.some((a) => a.grave) || !!nuevos.get(p)?.some((a) => a.grave));

/** Cada aviso grave que frenó algo y cuándo se arregló: en la primera revisión de después que sale bien, aunque sea deshaciéndolo. */
export function arreglos(pasos: Paso[]): { fecha: string; donde: string; que: string; arreglado?: string }[] {
  const orden = revisadas(pasos);
  const nuevos = avisosNuevos(pasos);
  return orden.flatMap((p, i) => {
    if (p.estado !== "frenado") return [];
    const luego = orden.slice(i + 1).find((q) => q.estado === "sin-cambios" || q.estado.startsWith("publicado"));
    return nuevos.get(p)!.filter((a) => a.grave).map((a) => ({ fecha: p.fecha, donde: a.donde, que: a.que, arreglado: luego?.fecha }));
  });
}

export const nombreDelMes = (mes: string) => `${MESES[Number(mes.slice(5)) - 1]} de ${mes.slice(0, 4)}`;

/** Los cambios del cliente en ese mes que llegaron a algo: se publicaron o se frenaron. */
const cambiosDelMes = (mes: string, pasos: Paso[]) => pasos.filter((p) => p.rama === "contenido" && diaAqui(p.fecha).startsWith(mes) && !["en-curso", "sin-cambios", "sincronizado", "agrupado"].includes(p.estado));
const arreglosDelMes = (mes: string, pasos: Paso[]) => arreglos(pasos).filter((x) => diaAqui(x.fecha).startsWith(mes));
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
  const frenados = delMes.filter(porLoSuyo(avisosNuevos(pasos))).length;
  const pendientes = new Set(arreglosDelMes(mes, pasos).filter((x) => !x.arreglado).map((x) => x.donde)).size;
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
  const nuevos = avisosNuevos(pasos);
  const frenados = delMes.filter(porLoSuyo(nuevos));
  const detras = delMes.filter((p) => p.estado === "frenado").length - frenados.length;
  const de = (estado: Paso["estado"]) => delMes.filter((p) => p.estado === estado).length;
  const partes = [
    cuantos(publicados.length, "se publicó", "se publicaron"),
    `${cuantos(frenados.length, "se frenó", "se frenaron")} antes de llegar a la web`,
    ...(detras ? [`${cuantos(detras, "se quedó", "se quedaron")} detrás de otro sin corregir`] : []),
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
  const lista = arreglosDelMes(mes, pasos);
  if (frenados.length) {
    l.push("## Lo que se frenó", "");
    for (const x of lista) l.push(`- ${dia(x.fecha)} · ${x.donde}: ${x.que}${x.arreglado ? ` · se corrigió el ${dia(x.arreglado)}` : " · **sin arreglar todavía**"}`);
    l.push("");
  }
  const leves = delMes.flatMap((p) => nuevos.get(p)!.filter((x) => !x.grave).map((x) => ({ p, x })));
  if (leves.length) {
    l.push("## Se publicó, pero conviene mirarlo", "");
    for (const { p, x } of leves) l.push(`- ${dia(p.fecha)} · ${x.donde}: ${x.que}`);
    l.push("");
  }
  return l.join("\n");
}
