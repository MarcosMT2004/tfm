// «Cartel para pedir reseñas» (ronda 14, función 4). Un cartel para el mostrador o tarjetas para dar con la cuenta: el
// QR abre directamente la pantalla de escribir la reseña. Todo sale de aquí: no se manda nada a ninguna parte.
import { fuente } from "../app/informe-pdf.js";
import { esc } from "../app/vista.js";
import { qrSvg } from "../carta/qr.js";
import { colores } from "../../plantillas/web-nueva/diseno.mjs";

export interface Cartel {
  negocio: string;
  frase: string;
  enlace: string;
  color: string;
  tarjetas: boolean;
}
export const FRASE = "¿Has estado a gusto?";

/** Los enlaces para dejar reseñas que da Google. Otros (TripAdvisor…) valen, pero conviene probarlos. */
const DE_GOOGLE = /^https:\/\/(g\.page|maps\.app\.goo\.gl|(www\.|search\.|maps\.)?google\.[a-z.]{2,6})\//i;

/** Qué le pasa al enlace, si le pasa algo. «grave»: con él no se puede hacer el QR. */
export function avisoDelEnlace(e: string): { grave: boolean; texto: string } | undefined {
  const t = e.trim();
  if (!t) return { grave: true, texto: "Pega el enlace para dejar reseñas" };
  if (!/^https:\/\/[^\s/]+\.[^\s]+$/i.test(t)) return { grave: true, texto: "Tiene que ser una dirección que empiece por https://" };
  if (t.length > 200) return { grave: true, texto: "Es demasiado largo: usa el corto que da Google, g.page/r/…" };
  return DE_GOOGLE.test(t) ? undefined : { grave: false, texto: "No es de Google. Pruébalo con el móvil antes de imprimir" };
}

export function htmlDelCartel(d: Cartel): string {
  const mal = avisoDelEnlace(d.enlace)?.grave;
  const c = colores(d.color);
  // el QR va siempre en negro sobre blanco: es como mejor lo leen las cámaras
  const qr = mal ? '<div class="qr vacio">Aquí irá el QR</div>' : `<div class="qr">${qrSvg(d.enlace.trim())}</div>`;
  const uno = `<article><h1>${esc(d.frase || FRASE)}</h1>${qr}<p>Cuéntalo en Google.<br>Apunta con la cámara del móvil.</p><b>${esc(d.negocio || "Tu negocio")}</b></article>`;
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Cartel para pedir reseñas</title><style>
@font-face { font-family: "Figtree"; src: ${fuente("figtree.woff2")}; font-weight: 300 900; }
@font-face { font-family: "Bricolage Grotesque"; src: ${fuente("bricolage-grotesque.woff2")}; font-weight: 200 800; }
@page { size: A4; margin: 0; } * { box-sizing: border-box; } body { margin: 0; width: 210mm; height: 297mm; overflow: hidden; font-family: "Figtree", sans-serif; color: ${c.encima}; }
article { display: grid; grid-template-rows: auto 1fr auto auto; overflow: hidden; background: ${c.marca}; }
h1 { margin: 0; font: 750 1em/.95 "Bricolage Grotesque", sans-serif; letter-spacing: -.03em; text-wrap: balance; overflow-wrap: anywhere; } p { margin: 0; } b { overflow-wrap: anywhere; }
.qr { background: #fff; align-self: center; justify-self: start; } .qr svg { display: block; width: 100%; height: 100%; } .vacio { display: grid; place-items: center; color: #565c66; text-align: center; }
${
  d.tarjetas
    ? `body { display: grid; grid-template: repeat(4, 55mm) / repeat(2, 85mm); place-content: center; gap: 6mm; }
article { grid-template: auto 1fr auto / 1fr 34mm; gap: 1mm 4mm; padding: 5mm; outline: .2mm dashed #9aa0a8; outline-offset: 0; } h1 { font-size: 15pt; } .qr { grid-column: 2; grid-row: 1 / -1; width: 34mm; height: 34mm; padding: 1mm; font-size: 8pt; } p { font-size: 8.5pt; line-height: 1.3; align-self: end; } b { font-size: 9pt; }`
    : `article { height: 297mm; padding: 22mm 20mm 18mm; } h1 { font-size: ${(d.frase || FRASE).length > 34 ? 50 : 74}pt; } .qr { width: 118mm; height: 118mm; padding: 4mm; } p { font-size: 24pt; line-height: 1.25; } b { margin-top: 9mm; font-size: 17pt; }`
}
</style></head><body>${d.tarjetas ? uno.repeat(8) : uno}</body></html>`;
}
