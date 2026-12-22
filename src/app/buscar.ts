// Ronda 8, función 5: buscar un texto en lo que han escrito los clientes en todas las webs a la vez y, si
// hace falta, cambiarlo (el año del pie, un teléfono, una marca). Solo mira lo que se edita desde el panel, no
// el código. El cambio se propone en cada web en la rama «contenido»: al aceptarlo, lo revisa el Guardián.
import type { Formato } from "../cliente-torpe/datos.js";
import type { Ruta } from "../cliente-torpe/panel.js";

export interface TextoDelPanel {
  archivo: string;
  formato: Formato;
  ruta: Ruta;
  etiqueta: string;
  valor: string;
}

/**
 * Dónde sale lo buscado, sin fijarse en tildes ni mayúsculas. Se compara una versión sin tildes del texto y se
 * apunta de qué letra del original sale cada una, para cambiar justo esa parte.
 */
function sitios(texto: string, buscado: string): [desde: number, hasta: number][] {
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
  for (let p = limpio.indexOf(b); p >= 0; p = limpio.indexOf(b, p + b.length)) salida.push([origen[p], origen[p + b.length] ?? texto.length]);
  return salida;
}

export const buscarEnTextos = <T extends TextoDelPanel>(textos: T[], buscado: string): (T & { veces: number })[] =>
  textos.flatMap((t) => {
    const veces = sitios(t.valor, buscado).length;
    return veces ? [{ ...t, veces }] : [];
  });

export function cambiarTexto(texto: string, buscado: string, nuevo: string): string {
  let salida = "";
  let desde = 0;
  for (const [a, b] of sitios(texto, buscado)) {
    salida += texto.slice(desde, a) + nuevo;
    desde = b;
  }
  return salida + texto.slice(desde);
}

/** El primer sitio donde sale, con un poco de texto a cada lado. */
export function trozo(texto: string, buscado: string, lado = 40): { antes: string; encontrado: string; despues: string } {
  const [a, b] = sitios(texto, buscado)[0] ?? [0, 0];
  return {
    antes: (a > lado ? "…" : "") + texto.slice(Math.max(0, a - lado), a),
    encontrado: texto.slice(a, b),
    despues: texto.slice(b, b + lado) + (b + lado < texto.length ? "…" : ""),
  };
}
