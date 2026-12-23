// Mejora 1 de la segunda tanda (2026-12-16): vista previa con lo que cambia recuadrado.
//
// El Guardián ya hace dos capturas del móvil, antes y después (capturas.ts). Aquí se comparan píxel a píxel
// en el navegador (un <canvas>, sin librerías) y se deja una sola imagen, comparacion.png, con las dos una
// al lado de la otra y lo que cambia recuadrado en rojo. Así Marcos (y el cliente) ven el cambio de un
// vistazo, sin buscar la diferencia.
import { readFileSync } from "node:fs";
import { chromium } from "playwright";

export interface Zona {
  x: number;
  y: number;
  ancho: number;
  alto: number;
}

/**
 * Las zonas que cambian, a partir de una rejilla de celdas (true = algún píxel de esa celda cambia).
 * Las celdas que se tocan (también en diagonal) forman una zona; cada zona es su recuadro. En celdas.
 */
export function zonasCambiadas(celdas: boolean[], ancho: number, alto: number): Zona[] {
  const vista = new Array(celdas.length).fill(false);
  const zonas: Zona[] = [];
  for (let i = 0; i < celdas.length; i++) {
    if (!celdas[i] || vista[i]) continue;
    // recorrer la mancha entera desde esta celda
    let [x0, y0, x1, y1] = [ancho, alto, -1, -1];
    const pila = [i];
    vista[i] = true;
    while (pila.length) {
      const c = pila.pop()!;
      const x = c % ancho;
      const y = Math.floor(c / ancho);
      [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          const n = ny * ancho + nx;
          if (nx >= 0 && ny >= 0 && nx < ancho && ny < alto && celdas[n] && !vista[n]) {
            vista[n] = true;
            pila.push(n);
          }
        }
    }
    zonas.push({ x: x0, y: y0, ancho: x1 - x0 + 1, alto: y1 - y0 + 1 });
  }
  return zonas.sort((a, b) => a.y - b.y || a.x - b.x);
}

/** Junta los recuadros que están a `distancia` px o menos (las líneas de un mismo párrafo), hasta que no queda ninguno cerca. */
export function unirCercanas(zonas: Zona[], distancia: number): Zona[] {
  const lista = zonas.map((z) => ({ ...z }));
  const cerca = (a: Zona, b: Zona) => a.x <= b.x + b.ancho + distancia && b.x <= a.x + a.ancho + distancia && a.y <= b.y + b.alto + distancia && b.y <= a.y + a.alto + distancia;
  for (let i = 0; i < lista.length; i++)
    for (let j = i + 1; j < lista.length; j++)
      if (cerca(lista[i], lista[j])) {
        const [a, b] = [lista[i], lista[j]];
        const x = Math.min(a.x, b.x);
        const y = Math.min(a.y, b.y);
        lista[i] = { x, y, ancho: Math.max(a.x + a.ancho, b.x + b.ancho) - x, alto: Math.max(a.y + a.alto, b.y + b.alto) - y };
        lista.splice(j, 1);
        j = i; // el recuadro ha crecido: se vuelve a mirar con todos
      }
  return lista.sort((a, b) => a.y - b.y || a.x - b.x);
}

const CELDA = 8; // px de la imagen: más pequeño marca mejor, más grande es más rápido
const UMBRAL = 48; // diferencia de color (suma de R, G y B) a partir de la que un píxel «cambia»

// Se manda como texto al navegador (con tsx, una función se transforma y allí falla: ver detector.ts).
const MEDIR = `async ([a, b, celda, umbral]) => {
  const cargar = (src) => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = src; });
  const [ia, ib] = await Promise.all([cargar(a), cargar(b)]);
  const ancho = Math.max(ia.width, ib.width), alto = Math.max(ia.height, ib.height);
  const pixeles = (img) => { const c = document.createElement("canvas"); c.width = ancho; c.height = alto; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, ancho, alto); x.drawImage(img, 0, 0); return x.getImageData(0, 0, ancho, alto).data; };
  const pa = pixeles(ia), pb = pixeles(ib);
  const cw = Math.ceil(ancho / celda), ch = Math.ceil(alto / celda);
  const celdas = new Array(cw * ch).fill(false);
  for (let y = 0; y < alto; y++) for (let x = 0; x < ancho; x++) {
    const p = (y * ancho + x) * 4;
    if (Math.abs(pa[p] - pb[p]) + Math.abs(pa[p + 1] - pb[p + 1]) + Math.abs(pa[p + 2] - pb[p + 2]) > umbral) celdas[Math.floor(y / celda) * cw + Math.floor(x / celda)] = true;
  }
  return { ancho, alto, cw, ch, celdas };
}`;

const dataUrl = (archivo: string) => `data:image/png;base64,${readFileSync(archivo).toString("base64")}`;

/** Compara dos capturas y deja `salida` (comparacion.png). Devuelve las zonas que cambian, en píxeles de la imagen. */
export async function compararCapturas(antes: string, despues: string, salida: string, primera = "Ahora"): Promise<{ zonas: Zona[] }> {
  const [a, b] = [dataUrl(antes), dataUrl(despues)];
  const navegador = await chromium.launch();
  try {
    const page = await navegador.newPage({ viewport: { width: 900, height: 900 }, deviceScaleFactor: 1 });
    const m = (await page.evaluate(`(${MEDIR})(${JSON.stringify([a, b, CELDA, UMBRAL])})`)) as { ancho: number; alto: number; cw: number; ch: number; celdas: boolean[] };
    const margen = CELDA; // un poco de aire alrededor del recuadro
    const zonas = unirCercanas(zonasCambiadas(m.celdas, m.cw, m.ch).map((z) => {
      const x = Math.max(0, z.x * CELDA - margen);
      const y = Math.max(0, z.y * CELDA - margen);
      return { x, y, ancho: Math.min(m.ancho, (z.x + z.ancho) * CELDA + margen) - x, alto: Math.min(m.alto, (z.y + z.alto) * CELDA + margen) - y };
    }), 3 * CELDA);
    // la imagen: las dos capturas a 360 px de ancho, con los recuadros encima de las dos
    const escala = 360 / m.ancho;
    const recuadros = zonas.map((z) => `<div class="zona" style="left:${z.x * escala}px;top:${z.y * escala}px;width:${z.ancho * escala}px;height:${z.alto * escala}px"></div>`).join("");
    const columna = (titulo: string, src: string) => `<figure><figcaption>${titulo}</figcaption><div class="foto"><img src="${src}">${recuadros}</div></figure>`;
    const pie = zonas.length ? `En rojo, lo que cambia (${zonas.length === 1 ? "1 sitio" : `${zonas.length} sitios`}).` : "En esta pantalla no se ve ninguna diferencia.";
    await page.setContent(`<!doctype html><meta charset="utf-8"><style>
      body { margin: 0; font: 15px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: #1d1d1b; background: #fff; }
      .marco { display: inline-block; padding: 16px; }
      .fila { display: flex; gap: 16px; }
      figure { margin: 0; }
      figcaption { font-weight: 600; margin-bottom: 6px; }
      .foto { position: relative; width: 360px; border: 1px solid #d9d9d4; border-radius: 10px; overflow: hidden; }
      .foto img { display: block; width: 360px; }
      .zona { position: absolute; border: 3px solid #d0021b; border-radius: 6px; box-sizing: border-box; }
      p { margin: 10px 0 0; color: #555; }
    </style><div class="marco"><div class="fila">${columna(primera, a)}${columna("Con el cambio", b)}</div><p>${pie}</p></div>`);
    await page.locator(".marco").screenshot({ path: salida });
    return { zonas };
  } finally {
    await navegador.close();
  }
}
