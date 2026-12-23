// Idea 3 de la tercera ronda: caracteres invisibles pegados de Word, WhatsApp o el correo. No se ven en
// el panel, pero cambian la web: un texto con espacios «duros» no se parte y se sale en el móvil (como un
// correo largo, pero sin que se note), y un campo obligatorio relleno solo con un invisible pasa la
// comprobación del panel y en la web sale vacío. Se avisa sin frenar y se dice cómo arreglarlo.
import type { Aviso } from "./comprobaciones.js";

const TIPOS: { nombre: string; patron: RegExp }[] = [
  { nombre: "espacio de ancho cero", patron: /[​‌‍⁠]/g },
  { nombre: "guion invisible", patron: /­/g },
  { nombre: "marca invisible de Word (BOM)", patron: /﻿/g },
  { nombre: "control de dirección del texto", patron: /[‪-‮⁦-⁩‎‏]/g },
  { nombre: "carácter de control", patron: /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g },
];

/** Espacios duros (U+00A0, U+202F) que unen al menos tres palabras seguidas: así la línea no se parte. */
const ESPACIOS_DUROS_SEGUIDOS = /\S+(?:[  ]\S+){3,}/g;

/** Cómo se dice en plural cada tipo («3 espacios de ancho cero»). */
const PLURAL: Record<string, string> = {
  "espacio de ancho cero": "espacios de ancho cero",
  "guion invisible": "guiones invisibles",
  "marca invisible de Word (BOM)": "marcas invisibles de Word (BOM)",
  "control de dirección del texto": "controles de dirección del texto",
  "carácter de control": "caracteres de control",
  "espacio que no deja partir la línea": "espacios que no dejan partir la línea",
};
const contar = (h: { nombre: string; cuantos: number }) => `${h.cuantos} ${h.cuantos === 1 ? h.nombre : PLURAL[h.nombre] ?? h.nombre}`;

/** La unión (U+200D) dentro de un emoji compuesto (👨‍👩‍👧, ❤️‍🔥) es parte del emoji, no un invisible pegado. */
const UNION_DE_EMOJI = /(?<=\p{Extended_Pictographic}\uFE0F?)\u200D(?=\p{Extended_Pictographic})/u;

export function invisibles(texto: string): { nombre: string; cuantos: number }[] {
  texto = texto.split(UNION_DE_EMOJI).join(""); // las uniones de los emojis no se cuentan
  const res: { nombre: string; cuantos: number }[] = [];
  for (const t of TIPOS) {
    const n = texto.match(t.patron)?.length ?? 0;
    if (n) res.push({ nombre: t.nombre, cuantos: n });
  }
  const duros = [...texto.matchAll(ESPACIOS_DUROS_SEGUIDOS)].reduce((n, m) => n + (m[0].match(/[  ]/g)?.length ?? 0), 0);
  if (duros) res.push({ nombre: "espacio que no deja partir la línea", cuantos: duros });
  return res;
}

/** El texto sin invisibles y con espacios normales (lo que el cliente quería escribir). */
export function limpiarInvisibles(texto: string): string {
  // se parte por las uniones de los emojis compuestos, para no romperlos al quitar los invisibles
  const partes = texto.replace(/[  ]/g, " ").split(UNION_DE_EMOJI);
  return partes.map((p) => TIPOS.reduce((t, x) => t.replace(x.patron, ""), p)).join("\u200D");
}

export function avisosDeInvisibles(cambios: { etiqueta: string; antes?: any; despues: any }[]): Aviso[] {
  const avisos: Aviso[] = [];
  for (const c of cambios) {
    // una lista de textos llega entera: de ella, solo los que ha escrito ahora
    const texto = Array.isArray(c.despues) ? c.despues.filter((t) => typeof t === "string" && ![c.antes].flat().includes(t)).join("\n") : c.despues;
    if (typeof texto !== "string" || !texto) continue;
    if (!limpiarInvisibles(texto).trim()) {
      avisos.push({
        grave: true, // el panel lo da por relleno y en la web hay un hueco: nadie lo quiere así
        donde: c.etiqueta,
        que: "parece relleno, pero solo tiene espacios o caracteres invisibles: en la web saldrá vacío",
        hacer: "borra el contenido del campo y escribe el texto a mano",
      });
      continue;
    }
    const hay = invisibles(texto);
    if (!hay.length) continue;
    avisos.push({
      grave: false,
      donde: c.etiqueta,
      que: `trae caracteres que no se ven (${hay.map(contar).join(", ")}), seguramente de copiar y pegar desde Word, WhatsApp o el correo; pueden hacer que el texto se salga en el móvil o se vea raro`,
      hacer: "pega el texto sin formato (Ctrl+Mayús+V) o escríbelo a mano",
    });
  }
  return avisos;
}
