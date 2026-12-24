// A quién avisar cuando algo no se arregla desde el panel. Los textos dicen siempre «quien te lleva la web», y aquí se
// cambia por su nombre si está en «marca» de .guardian.json: así vale para cualquiera que instale el Guardián.
const QUIEN = /quien te lleva la web/gi;

/** «avisa a quien te lleva la web» → «avisa a Marcos». Sin nombre, se queda igual. */
export function conNombre(texto: string, nombre?: string): string {
  const n = nombre?.trim();
  return n ? texto.replace(QUIEN, () => n) : texto;
}
