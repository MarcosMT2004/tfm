/**
 * ¿Cuánto de la foto se corta? Muchas plantillas meten las fotos en cajas de tamaño fijo con
 * «object-fit: cover»: la foto llena la caja y lo que sobra se corta. Con una foto apaisada no pasa
 * nada, pero si el cliente sube una vertical (un móvil) a una caja apaisada se pierde la cabeza de
 * la persona o la mitad del cartel. La web no se rompe ni da error: solo se ve mal.
 *
 * El navegador da el tamaño real de la foto (naturalWidth/Height) y el de la caja; aquí se hace la
 * cuenta (geometría simple, sin IA): con «cover» la foto se escala hasta tapar la caja entera, así
 * que la parte que se ve es caja / foto escalada.
 */

export interface FotoMedida {
  src?: string;
  nw: number; // ancho real de la foto
  nh: number; // alto real
  w: number; // ancho de la caja en la página
  h: number; // alto de la caja
  ajuste: string; // object-fit
}

/** Parte de la foto que no se ve (de 0 a 1). Solo «cover» recorta; «contain», «fill»… la enseñan entera. */
export function parteOculta(f: FotoMedida): number {
  if (f.ajuste !== "cover" || !f.nw || !f.nh || !f.w || !f.h) return 0;
  const escala = Math.max(f.w / f.nw, f.h / f.nh);
  const visible = (f.w * f.h) / (f.nw * escala * f.nh * escala);
  return Math.max(0, 1 - visible);
}

/** Desde cuánto se avisa: perder hasta un 40 % es lo normal en una foto de cabecera. */
export const LIMITE_RECORTE = 0.4;

/** Las fotos que pierden más del límite, con el porcentaje que se pierde. */
export function fotosRecortadas(fotos: FotoMedida[]): (FotoMedida & { oculto: number })[] {
  return fotos
    .map((f) => ({ ...f, oculto: Math.round(parteOculta(f) * 100) }))
    .filter((f) => f.oculto > LIMITE_RECORTE * 100);
}
