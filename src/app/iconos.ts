// Iconos propios de la app (13-12-2026). Todos salen del arco del logo (la puerta que vigila el Guardián) y de
// una bola (el cambio del cliente), para que la app hable el mismo idioma que el logo y no parezca de catálogo.
// Se dibujan sobre una rejilla de 16 × 16 y se pintan con el color del texto (currentColor).
import { readFileSync } from "node:fs";

/** El cuerpo del logo, leído de icono.svg (si el logo cambia, los iconos cambian con él). */
export const ARCO = /class="c cuerpo" d="([^"]+)"/.exec(readFileSync(new URL("./estatico/icono.svg", import.meta.url), "utf-8"))![1];
// caja del arco dentro del dibujo del logo (618 × 618): x de 23 a 570, y de 91 a 531
const X0 = 23, Y0 = 91, ANCHO = 547, ALTO = 440;

/** El arco con su esquina de arriba a la izquierda en (x, y) y w de ancho (mantiene la forma). */
function arco(x: number, y: number, w: number): string {
  const s = w / ANCHO;
  return `<path transform="translate(${(x - X0 * s).toFixed(2)} ${(y - Y0 * s).toFixed(2)}) scale(${s.toFixed(5)})" d="${ARCO}"/>`;
}
/** El arco apoyado en la línea «base», con ancho w y alto h (estirado, para las barras de Resultados). */
function arcoAlto(x: number, base: number, w: number, h: number): string {
  const sx = w / ANCHO, sy = h / ALTO;
  return `<path transform="translate(${(x - X0 * sx).toFixed(2)} ${(base - h - Y0 * sy).toFixed(2)}) scale(${sx.toFixed(5)} ${sy.toFixed(5)})" d="${ARCO}"/>`;
}
const bola = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
const svg = (clase: string, dentro: string, tam = 16) =>
  `<svg class="${clase}" viewBox="0 0 16 16" width="${tam}" height="${tam}" fill="currentColor" aria-hidden="true">${dentro}</svg>`;

/** Menú lateral: cinco dibujos bien distintos a 16 px. */
export const ICONOS_MENU = {
  webs: svg("icono", arco(1, 2.6, 14)), // la puerta
  pendiente: svg("icono", arco(1, 5, 11) + bola(12.6, 3.6, 2.5)), // la puerta con algo esperando
  herramientas: svg("icono", arco(0.6, 1.6, 6.6) + arco(8.8, 1.6, 6.6) + arco(0.6, 9.4, 6.6) + bola(12.1, 12, 2.7)), // varias puertas y la bola: donde se elige
  probar: svg("icono", `<path d="M3 14.6V8.2a5 5 0 0 1 10 0v6.4" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>` + bola(8, 11.4, 2.4)), // se prueba el paso
  cifras: svg("icono", arcoAlto(0.8, 14.6, 4.3, 6) + arcoAlto(5.85, 14.6, 4.3, 9.5) + arcoAlto(10.9, 14.6, 4.3, 13)), // tres puertas que suben
};

/**
 * Estados, contando la historia de la puerta: publicado, la bola ha cruzado; frenado, la puerta cerrada y la
 * bola fuera; aviso, la bola en el umbral; neutro, el arco de rayas; hueco (aún sin estado), de puntitos.
 */
export const DIBUJOS_ESTADO = {
  bien: arco(1, 2.6, 14) + bola(8, 11.3, 2.3),
  mal: arco(4.2, 4, 11) + `<rect x="7.3" y="9.2" width="4.8" height="5.4" rx="1"/>` + bola(2.4, 13.2, 2),
  aviso: arco(1, 2.6, 14) + bola(2.6, 13.4, 2.3),
  neutro: `<path d="M2.5 14.5V8.5a5.5 5.5 0 0 1 11 0v6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-dasharray="1.6 1.7" stroke-linecap="round"/>`,
  acento: arco(1, 2.6, 14) + bola(9.1, 7.2, 1.7),
  hueco: `<path d="M2.5 14.5V8.5a5.5 5.5 0 0 1 11 0v6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-dasharray=".1 2.6" stroke-linecap="round"/>`,
};

/** El arco con la bola dentro, para lo que se prueba (reglas y resultados). */
export const DIBUJO_PROBAR = ICONOS_MENU.probar;

/** El arco del logo en grande, detrás de la inicial de una web sin foto. */
export const ARCO_GRANDE = svg("arco-grande", arco(1, 2.6, 14));

/** «Todo en orden»: el logo mismo, con su pupila (el Guardián vigilando). */
export const ICONO_ORDEN = svg("icono-orden", arco(1, 2.6, 14) + bola(9.1, 7.2, 1.7), 22);
