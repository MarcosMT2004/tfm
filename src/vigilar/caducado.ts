// Mejora 2 de la ronda 6 (2026-12-16): contenido caducado.
//
// El «Horario de Navidad» que sigue puesto en febrero, el concierto del sábado pasado que sigue anunciado,
// la oferta «hasta el 31» que sigue arriba. No rompe nada (el Guardián no lo ve), pero queda fatal y es lo
// primero que ve un visitante. La vigilancia diaria lo busca en el texto de las páginas publicadas.
//
// Para no dar falsas alarmas con fechas que son historia (una exposición de 2019, una noticia), una fecha
// solo cuenta si su frase anuncia algo («hasta», «próximo», «oferta», «abierto»…) y pasó hace poco:
//   - con año: entre ayer y hace un año (más vieja, es un archivo, no un anuncio olvidado);
//   - sin año («el 23 de enero»): la última vez que fue esa fecha, si fue hace menos de dos meses (si no,
//     puede ser algo de todos los años, como «cerrado el 15 de agosto»).
// Solo español, que es lo que hablan las webs de Marcos.

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DIA = 86_400_000;
const ANUNCIO = /\b(hasta|pr[oó]xim[oa]s?|abiert[oa]s?|horarios?|ofertas?|promoci[oó]n|promociones|descuentos?|inscripci[oó]n|inscripciones|reservas?|reserva tu|plazas|eventos?|conciertos?|talleres|taller|cursos?|te esperamos|no te pierdas|cerrad[oa]s?|vacaciones|v[aá]lid[oa]s?|este (?:s[aá]bado|domingo|lunes|martes|mi[eé]rcoles|jueves|viernes))\b/i;
const CON_NOMBRE = new RegExp(`\\b(\\d{1,2})(?:\\s+de)?\\s+(${MESES.join("|")})(?:\\s+(?:de|del)\\s+(\\d{4}))?`, "gi");
const CON_NUMEROS = /\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})\b/g;
const TEMPORADAS: { nombre: string; patron: RegExp; enTemporada: (mes: number, dia: number) => boolean }[] = [
  { nombre: "Navidad", patron: /\b(navidad(?:es)?|navideñ[oa]s?|nochebuena|nochevieja|reyes magos)\b/i, enTemporada: (m, d) => (m === 11 && d >= 15) || m === 12 || (m === 1 && d <= 10) },
  { nombre: "Black Friday", patron: /\b(black friday|cyber monday)\b/i, enTemporada: (m, d) => m === 11 || (m === 12 && d <= 5) },
];

export interface Caducado {
  que: string;
  /** La fecha que ya pasó (AAAA-MM-DD); sin fecha si es algo de temporada. */
  fecha?: string;
}

/** El texto que ve un visitante: sin etiquetas, scripts ni estilos, y con las entidades más comunes. */
export function textoVisible(html: string): string {
  return html
    .replace(/<(script|style|noscript|template)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, " ")
    .replace(/ ([.,;:!?])/g, "$1")
    .trim();
}

/** La frase que contiene la posición i (hasta 140 letras), para enseñarla en el aviso. */
function fraseDe(texto: string, i: number, largo: number): string {
  const ini = Math.max(texto.lastIndexOf(". ", i) + 1, texto.lastIndexOf("! ", i) + 1, texto.lastIndexOf("? ", i) + 1, i - 80);
  const fines = [". ", "! ", "? "].map((s) => texto.indexOf(s, i + largo)).filter((x) => x >= 0);
  const fin = Math.min(fines.length ? Math.min(...fines) + 1 : texto.length, i + largo + 80);
  return texto.slice(ini, fin).trim();
}

const iso = (d: Date) => d.toISOString().slice(0, 10);
const fechaLarga = (d: Date) => `${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}${d.getUTCFullYear() ? ` de ${d.getUTCFullYear()}` : ""}`;

/** Los anuncios caducados de un texto (el de una página, o el de varias juntas). */
export function contenidoCaducado(texto: string, hoy: Date): Caducado[] {
  const salida = new Map<string, Caducado>();
  const dHoy = Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth(), hoy.getUTCDate());
  const mirar = (i: number, largo: number, dia: number, mes: number, anio?: number) => {
    if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return;
    const frase = fraseDe(texto, i, largo);
    if (!ANUNCIO.test(frase)) return;
    let fecha: number;
    if (anio) {
      fecha = Date.UTC(anio, mes - 1, dia);
      const hace = (dHoy - fecha) / DIA;
      if (hace < 1 || hace > 365) return;
    } else {
      fecha = Date.UTC(hoy.getUTCFullYear(), mes - 1, dia);
      if (fecha >= dHoy) fecha = Date.UTC(hoy.getUTCFullYear() - 1, mes - 1, dia);
      const hace = (dHoy - fecha) / DIA;
      if (hace < 1 || hace > 60) return;
    }
    const d = new Date(fecha);
    const que = `la web anuncia «${frase}» y el ${fechaLarga(d)} ya pasó`;
    if (![...salida.values()].some((c) => c.que.includes(`«${frase}»`))) salida.set(que, { que, fecha: iso(d) });
  };
  for (const m of texto.matchAll(CON_NOMBRE)) mirar(m.index!, m[0].length, Number(m[1]), MESES.indexOf(m[2].toLowerCase()) + 1, m[3] ? Number(m[3]) : undefined);
  for (const m of texto.matchAll(CON_NUMEROS)) mirar(m.index!, m[0].length, Number(m[1]), Number(m[2]), m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]));
  const mes = hoy.getUTCMonth() + 1;
  for (const t of TEMPORADAS) {
    const m = texto.match(t.patron);
    if (m && !t.enTemporada(mes, hoy.getUTCDate())) {
      const que = `la web sigue hablando de ${t.nombre} («${fraseDe(texto, m.index!, m[0].length)}») y ya no es temporada`;
      salida.set(que, { que });
    }
  }
  return [...salida.values()];
}
