// La hoja que se imprime: carta con precios o catálogo con fotos, con el QR que lleva a la web.
import { fuente } from "../app/informe-pdf.js";
import type { Grupo } from "./datos.js";
import { qrSvg } from "./qr.js";

export interface Impreso {
  titulo: string;
  frase?: string;
  color: string;
  papel: "A4" | "A5";
  grupos: Grupo[];
  url?: string; // sin dirección, no hay QR
  fotos: Map<string, string>; // ruta de la foto → «data:…»
}

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function htmlDeLaCarta(d: Impreso): string {
  const color = /^#[0-9a-f]{6}$/i.test(d.color) ? d.color : "#1b1d21";
  const total = d.grupos.reduce((n, g) => n + g.filas.length, 0);
  const conFotos = d.fotos.size > 0;
  // con muchas cosas, dos columnas (en A5 no caben)
  const columnas = !conFotos && d.papel === "A4" && total > 14 ? 2 : 1;
  const escala = d.papel === "A5" ? 0.78 : 1;
  const linea = (f: Grupo["filas"][number]) => `<li><div class="l"><h3>${esc(f.titulo)}</h3>${f.precio ? `<i></i><b>${esc(f.precio)}</b>` : ""}</div>${f.texto ? `<p>${esc(f.texto)}</p>` : ""}</li>`;
  const ficha = (f: Grupo["filas"][number]) => `<li>${f.foto && d.fotos.has(f.foto) ? `<img src="${d.fotos.get(f.foto)}" alt="">` : `<div class="hueco"></div>`}<h3>${esc(f.titulo)}</h3>${f.texto ? `<p>${esc(f.texto)}</p>` : ""}${f.precio ? `<b>${esc(f.precio)}</b>` : ""}</li>`;
  const pie = d.url ? `<div class="pie">${qrSvg(d.url)}<div><strong>Siempre al día en la web</strong><span>${esc(d.url.replace(/^https?:\/\/(www\.)?|\/$/g, ""))}</span></div></div>` : "";
  const apartado = (g: Grupo) => `<section>${g.nombre ? `<h2>${esc(g.nombre)}</h2>` : ""}<ul>${g.filas.map(conFotos ? ficha : linea).join("")}</ul></section>`;
  // En una sola columna, las tres últimas líneas van pegadas al QR: así no se queda solo en otra hoja.
  const ultimo = d.grupos.at(-1);
  const pegar = !conFotos && columnas === 1 && pie && ultimo && ultimo.filas.length > 3;
  const cuerpo = pegar
    ? [...d.grupos.slice(0, -1), { ...ultimo, filas: ultimo.filas.slice(0, -3) }].map(apartado).join("").replace(/<\/section>$/, `<div class="cola"><ul>${ultimo.filas.slice(-3).map(linea).join("")}</ul>${pie}</div></section>`)
    : d.grupos.map(apartado).join("");
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>${esc(d.titulo)}</title>
<style>
@font-face { font-family: "Figtree"; src: ${fuente("figtree.woff2")}; font-weight: 300 900; }
@font-face { font-family: "Bricolage Grotesque"; src: ${fuente("bricolage-grotesque.woff2")}; font-weight: 200 800; }
@page { size: ${d.papel}; margin: 0; }
* { box-sizing: border-box; } html { font-size: ${12 * escala}pt; }
body { margin: 0; font-family: "Figtree", sans-serif; color: #1b1d21; line-height: 1.4; }
table { width: 100%; border-collapse: collapse; } thead td, tfoot td { height: 2.6rem; padding: 0; } td { padding: 0 3.6rem; }
header { text-align: center; padding: .6rem 0 1.8rem; }
h1 { font: 700 4.4rem/.98 "Bricolage Grotesque", sans-serif; letter-spacing: -.03em; margin: 0; color: ${color}; text-wrap: balance; overflow-wrap: anywhere; }
header p { margin: .7rem 0 0; font-size: 1.2rem; }
${columnas > 1 ? "main { columns: 2; column-gap: 3.2rem; }" : ""}
section { margin-bottom: 2rem; }
h2 { font: 650 1.75rem/1.1 "Bricolage Grotesque", sans-serif; margin: 0 0 .8rem; padding-bottom: .45rem; border-bottom: .16rem solid ${color}; color: ${color}; break-after: avoid; }
ul { list-style: none; margin: 0; padding: 0; } h3 { margin: 0; font-weight: 600; font-size: 1.1rem; } li p { margin: .1rem 0 0; font-size: .95rem; color: #565c66; }
.cola { break-inside: avoid; } section:has(.cola) { margin-bottom: 0; }
.carta li { break-inside: avoid; margin-bottom: .85rem; }
.l { display: flex; align-items: baseline; gap: .45rem; } .l i { flex: 1; min-width: 1rem; border-bottom: .13rem dotted #b9bec6; } .l b { white-space: nowrap; font-size: 1.1rem; }
.catalogo ul { display: grid; grid-template-columns: repeat(${d.papel === "A4" ? 3 : 2}, minmax(0, 1fr)); gap: 1.7rem 1.3rem; } .catalogo li { break-inside: avoid; }
.catalogo img, .hueco { display: block; width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: .4rem; background: #eceef1; margin-bottom: .6rem; } .catalogo b { color: ${color}; }
.pie { display: flex; align-items: center; justify-content: center; gap: 1.4rem; margin-top: 1rem; break-inside: avoid; } .pie svg { width: 7.4rem; height: 7.4rem; }
.pie strong { display: block; font: 650 1.45rem/1.15 "Bricolage Grotesque", sans-serif; } .pie span { color: #565c66; overflow-wrap: anywhere; }
</style></head><body><table><thead><tr><td></td></tr></thead><tfoot><tr><td></td></tr></tfoot><tbody><tr><td>
<header><h1>${esc(d.titulo)}</h1>${d.frase ? `<p>${esc(d.frase)}</p>` : ""}</header>
<main class="${conFotos ? "catalogo" : "carta"}">${cuerpo}</main>
${pegar ? "" : pie}
</td></tr></tbody></table></body></html>`;
}
