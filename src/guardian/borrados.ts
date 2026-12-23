// Idea 6 de la tercera ronda: borrados sin querer y contenido que se pierde al guardar. En Pages CMS está
// abierta la incidencia #482 («iframe embeds are lost when an entry is saved from the visual editor»), y
// un cliente puede borrar media página sin darse cuenta (seleccionar todo y escribir encima). El Guardián
// compara cada texto antes y después: si pierde más de la mitad, o desaparecen vídeos, fotos o enlaces
// que tenía, lo pregunta antes de publicar. No frena: puede ser a propósito.
import type { Aviso } from "./comprobaciones.js";

const MINIMO = 200; // en textos cortos (un título, un horario) cambiarlo entero es lo normal
const PERDIDA = 0.5; // avisa si queda menos de la mitad

/** Vídeos incrustados, fotos y enlaces que tiene un texto (en Markdown o en HTML). */
export function piezas(t: string) {
  const videos = (t.match(/<(iframe|video|embed)\b/gi) ?? []).length;
  const fotos = (t.match(/!\[[^\]]*\]\([^)]*\)/g) ?? []).length + (t.match(/<img\b/gi) ?? []).length;
  const enlaces = (t.match(/(?<!!)\[[^\]]*\]\([^)]*\)/g) ?? []).length + (t.match(/<a\s[^>]*href/gi) ?? []).length;
  return { videos, fotos, enlaces };
}

const plural = (n: number, una: string, varias: string) => `${n} ${n === 1 ? una : varias}`;

export function avisosDeBorrados(cambios: { etiqueta: string; antes: any; despues: any; quitado?: boolean }[]): Aviso[] {
  const avisos: Aviso[] = [];
  for (const c of cambios) {
    if (c.quitado) continue; // ha quitado el elemento entero de la lista: es lo que quería
    // al quitar uno de en medio, los de detrás suben un puesto: el texto no se ha borrado, está en otro sitio
    if (typeof c.antes === "string" && cambios.some((x) => x !== c && x.despues === c.antes)) continue;
    // ronda 12: seleccionar todo el párrafo y tocar una tecla, aunque el párrafo fuera corto
    const resto = typeof c.despues === "string" ? c.despues.trim() : "";
    if (typeof c.antes === "string" && c.antes.trim().length >= 30 && c.antes.length < MINIMO && resto.length > 0 && resto.length <= 3) {
      avisos.push({ grave: false, donde: c.etiqueta, que: `el texto entero (${c.antes.trim().length} letras) se ha quedado en «${resto}»`, hacer: "si no lo querías borrar, recupera la versión anterior desde el historial; si es a propósito, no hace falta nada" });
      continue;
    }
    // borrar un título y dejar un punto para que el panel deje guardar
    if (typeof c.antes === "string" && /\p{L}{2}/u.test(c.antes) && resto && !/[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(resto)) {
      avisos.push({ grave: false, donde: c.etiqueta, que: `el texto se ha quedado en «${resto.slice(0, 20)}»`, hacer: "escribe el texto; si no quieres que salga nada, déjalo vacío" });
      continue;
    }
    if (typeof c.antes !== "string" || c.antes.length < MINIMO) continue;
    const despues = typeof c.despues === "string" ? c.despues : "";
    const motivos: string[] = [];
    if (despues.length < c.antes.length * PERDIDA) {
      const pct = Math.round((100 * (c.antes.length - despues.length)) / c.antes.length);
      motivos.push(`se ha borrado el ${pct} % del texto (de ${c.antes.length} a ${despues.length} letras)`);
    }
    const a = piezas(c.antes);
    const d = piezas(despues);
    const perdidas = [
      a.videos > d.videos ? plural(a.videos - d.videos, "vídeo", "vídeos") : "",
      a.fotos > d.fotos ? plural(a.fotos - d.fotos, "foto", "fotos") : "",
      a.enlaces > d.enlaces ? plural(a.enlaces - d.enlaces, "enlace", "enlaces") : "",
    ].filter(Boolean);
    if (perdidas.length) motivos.push(`han desaparecido ${perdidas.join(", ")} que tenía el texto`);
    if (!motivos.length) continue;
    avisos.push({
      grave: false,
      donde: c.etiqueta,
      que: `${motivos.join(", y ")}`,
      hacer: "si no lo querías borrar, recupera la versión anterior desde el historial; si es a propósito, no hace falta nada",
    });
  }
  return avisos;
}
