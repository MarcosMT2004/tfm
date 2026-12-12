// Ampliación 1 (segunda parte): funciones puras para juzgar cada cambio que rompió una web real.
// Sin red: las usan reproducir.ts (repetir el cambio en una copia) y el resumen de cifras.

/** Lo que pasó al generar la web en una versión. */
export interface Generacion {
  ok: boolean;
  segundos: number;
  final: string; // últimas líneas de lo que escribió, sin colores
  agotado?: boolean; // se acabó el tiempo máximo
}

export type Veredicto = "se-reproduce" | "no-se-reproduce" | "sin-entorno";

export interface Reproduccion {
  repo: string;
  sha: string;
  antes: Generacion;
  despues: Generacion;
  veredicto: Veredicto;
}

/** ¿El cambio rompe la web en la copia? Solo vale si la versión de antes se genera bien aquí:
 *  si no, falta algo del entorno (una clave, otra versión) y la copia no sirve para juzgarlo. */
export function veredicto(antes: Generacion, despues: Generacion): Veredicto {
  if (!antes.ok || antes.agotado || despues.agotado) return "sin-entorno";
  return despues.ok ? "no-se-reproduce" : "se-reproduce";
}

// ---------------------------------------------------------------------------------------------
// ¿De dónde viene un fallo? Lo que GitHub guarda de cada comprobación en rojo: sus «anotaciones»
// (las líneas de error que destaca) y, si no se han borrado, el final del registro. Muchos «fallos»
// no son del contenido: la plataforma no estaba, se cancelaron a mano o chocaron dos publicaciones.

export type Origen = "a-la-vez" | "cancelado" | "tiempo" | "plataforma" | "configuracion" | "generar";

const ORIGENES: [Origen, RegExp][] = [
  // el cliente guarda dos cambios seguidos y la segunda publicación choca con la primera
  ["a-la-vez", /in progress deployment|Multiple artifacts named|Too many deployments/i],
  ["cancelado", /Canceled from the Vercel Dashboard/i],
  ["tiempo", /Timeout reached|has exceeded the maximum execution time/i],
  ["plataforma", /services aren't available|No artifacts named|Cache service responded with 5|githubstatus\.com/i],
  // falta una clave o un permiso que pone quien programa la web, no el cliente
  ["configuracion", /is not set\. Add it|could not read Username|Bad credentials|Resource not accessible by integration/i],
];

/** Origen de un fallo según sus anotaciones, la descripción de los estados (Vercel, Netlify…) y el registro. */
export function origenDelFallo(f: { anotaciones?: string[]; estados?: string[]; registro?: string }): Origen {
  const texto = [...(f.anotaciones ?? []), ...(f.estados ?? []), f.registro ?? ""].join("\n");
  return ORIGENES.find(([, re]) => re.test(texto))?.[0] ?? "generar";
}
