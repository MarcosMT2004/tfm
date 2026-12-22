// Ronda 8, función 5: buscar un texto en lo que han escrito los clientes en todas las webs a la vez y, si
// hace falta, cambiarlo (el año del pie, un teléfono, una marca). Solo mira lo que se edita desde el panel, no
// el código. El cambio se propone en cada web en la rama «contenido»: al aceptarlo, lo revisa el Guardián.
import type { Formato } from "../cliente-torpe/datos.js";
import type { CampoPanel, Ruta } from "../cliente-torpe/panel.js";

export interface TextoDelPanel {
  archivo: string;
  formato: Formato;
  ruta: Ruta;
  etiqueta: string;
  valor: string;
  /** Cómo describe el panel ese campo: de qué tipo es y cuánto cabe. */
  def?: CampoPanel;
}

/**
 * Dónde sale lo buscado, sin fijarse en tildes ni mayúsculas. Se compara una versión sin tildes del texto y se
 * apunta de qué letra del original sale cada una, para cambiar justo esa parte. `enteras`: que «ana» no salga en «mañana».
 */
function sitios(texto: string, buscado: string, enteras = false): [desde: number, hasta: number][] {
  const sinTildes = (t: string) => {
    let limpio = "";
    const origen: number[] = [];
    let i = 0;
    for (const letra of t) {
      for (const x of letra.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()) {
        limpio += x;
        for (let k = 0; k < x.length; k++) origen.push(i);
      }
      i += letra.length;
    }
    return { limpio, origen };
  };
  const b = sinTildes(buscado.trim()).limpio;
  if (!b) return [];
  const { limpio, origen } = sinTildes(texto);
  const salida: [number, number][] = [];
  for (let p = limpio.indexOf(b); p >= 0; p = limpio.indexOf(b, p + b.length))
    if (!enteras || !(/[a-z0-9]/.test(limpio[p - 1] ?? " ") || /[a-z0-9]/.test(limpio[p + b.length] ?? " "))) salida.push([origen[p], origen[p + b.length] ?? texto.length]);
  return salida;
}

export const buscarEnTextos = <T extends TextoDelPanel>(textos: T[], buscado: string, enteras = false): (T & { veces: number })[] =>
  textos.flatMap((t) => {
    const veces = sitios(t.valor, buscado, enteras).length;
    return veces ? [{ ...t, veces }] : [];
  });

/** Lo nuevo con las mayúsculas de lo que había: si el rótulo dice «CAFÉ» y se cambia «café» por «té», queda «TÉ». */
export function conSuForma(encontrado: string, buscado: string, nuevo: string): string {
  if (encontrado.normalize() === buscado.trim().normalize() || encontrado.toLowerCase() === encontrado.toUpperCase()) return nuevo;
  if (encontrado === encontrado.toUpperCase() && encontrado.length > 1 && buscado !== buscado.toUpperCase()) return nuevo.toUpperCase();
  const mayuscula = (t: string) => t[0] !== t[0]?.toLowerCase();
  return mayuscula(encontrado) && !mayuscula(buscado.trim()) ? nuevo.charAt(0).toUpperCase() + nuevo.slice(1) : nuevo;
}

export function cambiarTexto(texto: string, buscado: string, nuevo: string, enteras = false): string {
  let salida = "";
  let desde = 0;
  for (const [a, b] of sitios(texto, buscado, enteras)) {
    salida += texto.slice(desde, a) + conSuForma(texto.slice(a, b), buscado, nuevo);
    desde = b;
  }
  return salida + texto.slice(desde);
}

/** Cada sitio donde sale, con un poco de texto a cada lado y lo que se pondría en su lugar. */
export function trozos(texto: string, buscado: string, nuevo = "", enteras = false, lado = 40): { antes: string; encontrado: string; nuevo: string; despues: string }[] {
  return sitios(texto, buscado, enteras).map(([a, b]) => ({
    antes: (a > lado ? "…" : "") + texto.slice(Math.max(0, a - lado), a),
    encontrado: texto.slice(a, b),
    nuevo: conSuForma(texto.slice(a, b), buscado, nuevo),
    despues: texto.slice(b, b + lado) + (b + lado < texto.length ? "…" : ""),
  }));
}

/** El campo del panel que corresponde a un sitio de los datos: los números (posición en una lista) no cuentan. */
export function defDe(campos: CampoPanel[], ruta: Ruta): CampoPanel | undefined {
  let def: CampoPanel | undefined;
  for (const nombre of ruta)
    if (typeof nombre === "string") {
      def = (def ? def.fields ?? [] : campos).find((c) => c.name === nombre);
      if (!def) return undefined;
    }
  return def;
}

/** Por qué el panel no admitiría ese texto (si no, el cliente no podría volver a guardar esa página). */
export function porQueNoCabe(texto: string, def: CampoPanel | undefined): string | undefined {
  const maximo = def?.options?.maxlength;
  if (maximo && texto.length > maximo) return `quedaría en ${texto.length} letras y caben ${maximo}`;
  const patron = typeof def?.pattern === "string" ? { regex: def.pattern } : (def?.pattern as { regex: string; message?: string } | undefined);
  if (patron?.regex && !new RegExp(patron.regex).test(texto)) return patron.message ? `no cumple la regla del panel: ${patron.message.charAt(0).toLowerCase() + patron.message.slice(1)}` : "no cumple la regla del panel";
  return undefined;
}
