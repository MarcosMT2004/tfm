// «Prueba con usuarios» (ronda 11, función 1): las tareas, el cuestionario y las cuentas.
// El método es el de la nota del Obsidian «TFM - Prueba con usuarios»: tareas en voz alta, cuestionario SUS
// (Brooke, 1996) y tres preguntas. Aquí está sin pantallas, para poder probarlo.
import { notaSUS } from "../sus.js";

export type Perfil = "webs" | "cliente" | "ensayo";
export const PERFILES: Record<Perfil, string> = { webs: "hace webs", cliente: "cliente", ensayo: "ensayo" };

export type Como = "sola" | "ayuda" | "no" | "saltada";
export const COMO: Record<Como, string> = { sola: "✅", ayuda: "🟡", no: "❌", saltada: "—" };

export interface Persona {
  codigo: string; // P1, P2… nunca un nombre
  perfil: Perfil;
  fecha: string;
  tareas: Record<string, { segundos?: number; como: Como; nota?: string }>;
  enMarcha?: { tarea: string; desde: string };
  sus?: number[];
  abiertas: string[];
  terminada?: boolean;
}

export interface TareaUsuario {
  id: string;
  texto: string; // se lee tal cual
  hecha: string; // cuándo se da por hecha
  pista: string; // a los 3 minutos
  para: "webs" | "todos";
}

export const TAREAS: TareaUsuario[] = [
  { id: "T1", para: "webs", texto: "Mira si alguna de tus webs necesita que hagas algo ahora mismo y dime qué tendrías que hacer en la primera.", hecha: "llega a «Pendiente» y dice con sus palabras qué hay que hacer en la primera", pista: "Mira el menú de la izquierda" },
  { id: "T2", para: "todos", texto: "Un cliente ha hecho un cambio que no se ha publicado. Averigua qué intentó cambiar, por qué no se publicó y qué mensaje le llegó.", hecha: "abre el cambio frenado, explica el motivo y abre «Ver el correo al cliente»", pista: "Entra en la web que tiene el aviso rojo" },
  { id: "T3", para: "webs", texto: "¿Qué pasaría si el cliente pone una palabra larguísima en un título de Tierra Llana? Pruébalo sin tocar la web de verdad.", hecha: "usa «Probar», elige un título, pone una palabra larga y dice qué haría el Guardián", pista: "Hay un apartado para probar cambios" },
  { id: "T4", para: "webs", texto: "En la web de Víctor, prepara solo las reglas que evitan problemas al pegar código y mándalas.", hecha: "en «Fallos y reglas» deja marcadas solo las que dicen «si se pega código» y pulsa «Proponer las elegidas»", pista: "Las reglas están en una pestaña de la web" },
  { id: "T5", para: "webs", texto: "¿Tiene la web de Víctor el Guardián al día? Si no lo tiene, ponlo al día.", hecha: "ve que está sin actualizar y pulsa «Proponer la actualización»", pista: "Mira el resumen de la web" },
  { id: "T6", para: "webs", texto: "En el cambio que no se publicó, dile a la aplicación si el Guardián hizo bien en frenarlo.", hecha: "pulsa «Sí, era un fallo» o «No era un fallo»", pista: "Vuelve al cambio de antes" },
  { id: "T7", para: "todos", texto: "Busca el resumen de este mes de la web de Víctor y cuéntame qué pasó.", hecha: "abre «Informe del mes» y lo resume", pista: "Está en el historial de la web" },
];

// T7 es para todos, pero a quien hace webs ya le tocan seis: el guion se la deja solo a los clientes.
export const tareasDe = (p: Perfil): TareaUsuario[] => (p === "ensayo" ? TAREAS : p === "cliente" ? TAREAS.filter((t) => t.para === "todos") : TAREAS.filter((t) => t.id !== "T7"));

/** Las 10 frases del SUS. No se cambian ni de orden ni de texto: si no, la nota deja de poder compararse. */
export const FRASES = [
  "Creo que me gustaría usar esta aplicación con frecuencia.",
  "He encontrado la aplicación innecesariamente complicada.",
  "Me ha parecido fácil de usar.",
  "Creo que necesitaría la ayuda de una persona con conocimientos técnicos para usarla.",
  "Las distintas partes de la aplicación están bien integradas.",
  "He encontrado demasiadas incoherencias en la aplicación.",
  "Creo que la mayoría de la gente aprendería a usarla muy rápido.",
  "Me ha resultado muy engorrosa de usar.",
  "Me he sentido muy seguro/a usándola.",
  "He necesitado aprender muchas cosas antes de poder usarla.",
];
export const ABIERTAS = ["¿Qué es lo que más te ha costado?", "¿Qué esperabas encontrar y no estaba?", "¿Lo usarías en tu trabajo, o te gustaría que tu web lo tuviera? ¿Por qué?"];

export function nueva(otras: Persona[], perfil: Perfil): Persona {
  const n = Math.max(0, ...otras.map((p) => Number(p.codigo.slice(1)))) + 1;
  return { codigo: perfil === "ensayo" ? "P0" : `P${n}`, perfil, fecha: new Date().toISOString(), tareas: {}, abiertas: [] };
}

/** Por dónde va: la primera tarea sin hacer, el cuestionario, las preguntas o el final. */
export function siguiente(p: Persona): string {
  if (p.terminada) return "fin";
  return tareasDe(p.perfil).find((t) => !p.tareas[t.id])?.id ?? (p.sus ? "abiertas" : "sus");
}

/** Bangor, Kortum y Miller (2009): 51 aceptable, 71 buena, 85 excelente. */
export const lecturaSUS = (n: number): string => (n >= 85 ? "Excelente" : n >= 71 ? "Buena" : n >= 51 ? "Aceptable" : "Mala");

// t de Student al 95 % (dos colas) para 1 a 10 grados de libertad; con más, 2,1 vale para redondear.
const T95 = [12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228];

/** Entre qué notas estaría la media de mucha gente, con un 95 % de confianza. Con una persona no se puede saber. */
export function intervalo(notas: number[]): { desde: number; hasta: number } | undefined {
  const n = notas.length;
  if (n < 2) return undefined;
  const media = notas.reduce((a, b) => a + b, 0) / n;
  const desviacion = Math.sqrt(notas.reduce((s, x) => s + (x - media) ** 2, 0) / (n - 1));
  const margen = ((T95[n - 2] ?? 2.1) * desviacion) / Math.sqrt(n);
  return { desde: Math.max(0, media - margen), hasta: Math.min(100, media + margen) };
}

/** Qué parte de la gente lo haría sola, con un 95 % de confianza (Wald ajustado: el que se aconseja con pocas personas). */
export function exitoCon(solas: number, intentos: number): { desde: number; hasta: number } | undefined {
  if (!intentos) return undefined;
  const z = 1.96;
  const n = intentos + z * z;
  const p = (solas + (z * z) / 2) / n;
  const margen = z * Math.sqrt((p * (1 - p)) / n);
  return { desde: Math.max(0, Math.round((p - margen) * 100)), hasta: Math.min(100, Math.round((p + margen) * 100)) };
}

const mediana = (xs: number[]) => {
  const o = [...xs].sort((a, b) => a - b);
  return o.length % 2 ? o[(o.length - 1) / 2] : Math.round((o[o.length / 2 - 1] + o[o.length / 2]) / 2);
};

export interface Resumen {
  personas: number;
  sus?: { media: number; menor: number; mayor: number; entre?: { desde: number; hasta: number }; notas: { codigo: string; perfil: Perfil; nota: number }[] };
  tareas: { id: string; texto: string; solas: number; intentos: number; mediana?: number; entre?: { desde: number; hasta: number } }[];
  problemas: { tarea: string; codigo: string; nota: string }[];
}

/** Las cifras para la memoria. El ensayo (P0) no cuenta: quien hizo la app no puede puntuarla. */
export function resumir(todas: Persona[]): Resumen {
  const ps = todas.filter((p) => p.perfil !== "ensayo");
  const notas = ps.filter((p) => p.sus).map((p) => ({ codigo: p.codigo, perfil: p.perfil, nota: notaSUS(p.sus!) }));
  const n = notas.map((x) => x.nota);
  return {
    personas: ps.length,
    sus: n.length ? { media: n.reduce((a, b) => a + b, 0) / n.length, menor: Math.min(...n), mayor: Math.max(...n), entre: intervalo(n), notas } : undefined,
    tareas: TAREAS.map((t) => {
      const hechas = ps.flatMap((p) => (p.tareas[t.id] && p.tareas[t.id].como !== "saltada" ? [p.tareas[t.id]] : []));
      const solas = hechas.filter((h) => h.como === "sola").length;
      const tiempos = hechas.filter((h) => h.como !== "no" && h.segundos !== undefined).map((h) => h.segundos!);
      return { id: t.id, texto: t.texto, solas, intentos: hechas.length, mediana: tiempos.length ? mediana(tiempos) : undefined, entre: exitoCon(solas, hechas.length) };
    }),
    problemas: ps.flatMap((p) => Object.entries(p.tareas).flatMap(([tarea, t]) => (t.nota ? [{ tarea, codigo: p.codigo, nota: t.nota }] : []))),
  };
}

const celda = (t: string) => t.replace(/\|/g, "\\|").replace(/\s*\n\s*/g, " ");
const num = (n: number) => n.toFixed(1).replace(".", ",").replace(",0", "");

/** Las mismas tablas que tiene la nota del Obsidian, para pegarlas. */
export function enMarkdown(ps: Persona[]): string {
  const r = resumir(ps);
  const ids = TAREAS.map((t) => t.id);
  const fila = (xs: (string | number)[]) => `| ${xs.join(" | ")} |`;
  const raya = (n: number) => fila(Array(n).fill("---"));
  return [
    `Personas: ${r.personas}. ${r.sus ? `SUS: media ${num(r.sus.media)} (de ${num(r.sus.menor)} a ${num(r.sus.mayor)}), ${lecturaSUS(r.sus.media).toLowerCase()}.${r.sus.entre ? ` Con un 95 % de confianza, la media real está entre ${num(r.sus.entre.desde)} y ${num(r.sus.entre.hasta)}.` : ""}` : "Sin cuestionarios todavía."}`,
    [fila(["Persona", "Perfil", ...ids, "SUS", "Lo que más costó"]), raya(ids.length + 4), ...ps.map((p) => fila([p.codigo, PERFILES[p.perfil], ...ids.map((id) => (p.tareas[id] ? [p.tareas[id].segundos !== undefined && p.tareas[id].como !== "saltada" ? `${p.tareas[id].segundos} s` : "", COMO[p.tareas[id].como]].filter(Boolean).join(" ") : "—")), p.sus && p.perfil !== "ensayo" ? num(notaSUS(p.sus)) : "—", celda(p.abiertas[0] ?? "")]))].join("\n"),
    [fila(["Tarea", "La hacen solas", "Con un 95 % de confianza", "Tiempo (mediana)"]), raya(4), ...r.tareas.filter((t) => t.intentos).map((t) => fila([t.id, `${t.solas} de ${t.intentos}`, `del ${t.entre!.desde} % al ${t.entre!.hasta} %`, t.mediana === undefined ? "—" : `${t.mediana} s`]))].join("\n"),
    ...(r.problemas.length ? [[fila(["Problema", "Tarea", "Persona"]), raya(3), ...r.problemas.map((x) => fila([celda(x.nota), x.tarea, x.codigo]))].join("\n")] : []),
  ].join("\n\n") + "\n";
}
