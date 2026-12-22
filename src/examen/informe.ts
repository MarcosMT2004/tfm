// El examen de una web en PDF, para enseñárselo a quien podría contratar a Marcos (ronda 8, función 6).
// Primera hoja: la nota, la web tal como se ve en un móvil y por dónde empezar. Después, todo lo encontrado.
import { existsSync, readFileSync } from "node:fs";
import { fuente, type Marca } from "../app/informe-pdf.js";
import { esc } from "../app/vista.js";
import { AREAS, veredicto, type Examen, type Hallazgo } from "./puntuar.js";

const COLOR = { bien: "#1d7a46", aviso: "#b26a00", mal: "#c0362c" };
const tono = (n: number) => COLOR[veredicto(n).tono];
const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const PESO = { importante: "Importante", medio: "Conviene", detalle: "Detalle" };

/** «/» es la portada; una dirección larga, recortada y con sus tildes. */
export function sitio(d: string): string {
  let t = d;
  try {
    t = decodeURIComponent(d);
  } catch {
    // mal escrita: se deja como está
  }
  t = t.replace(/^https?:\/\/(www\.)?/, "");
  return t === "/" ? "La portada" : t.length > 60 ? `${t.slice(0, 57)}…` : t;
}

const hallazgo = (h: Hallazgo) => `<li class="${h.peso}"><h3>${esc(mayuscula(h.que))}</h3>
  <p>${esc(mayuscula(h.porque))}. <b>Arreglo:</b> ${esc(h.arreglo)}.</p>
  ${h.donde.length ? `<p class="donde">${h.donde.slice(0, 4).map((d) => esc(sitio(d))).join(" · ")}${h.donde.length > 4 ? ` y ${h.donde.length - 4} más` : ""}</p>` : ""}</li>`;

export function htmlDelExamen(e: Examen, marca: Marca, foto?: string): string {
  const color = /^#[0-9a-f]{6}$/i.test(marca.color ?? "") ? marca.color! : "#00463c";
  const v = veredicto(e.nota);
  const host = new URL(e.url).hostname.replace(/^www\./, "");
  const fecha = new Date(e.fecha).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Madrid" });
  const primeros = e.hallazgos.filter((h) => h.peso !== "detalle").slice(0, 3);
  const imagen = foto && existsSync(foto) ? `data:image/jpeg;base64,${readFileSync(foto).toString("base64")}` : undefined;
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>Examen de ${esc(host)}</title>
<style>
@font-face { font-family: "Figtree"; src: ${fuente("figtree.woff2")}; font-weight: 300 900; }
@font-face { font-family: "Bricolage Grotesque"; src: ${fuente("bricolage-grotesque.woff2")}; font-weight: 200 800; }
* { box-sizing: border-box; }
body { font: 10.5pt/1.5 "Figtree", sans-serif; color: #1b1d21; margin: 0; }
h1, h2, h3, .nota b, .area b { font-family: "Bricolage Grotesque", sans-serif; line-height: 1.15; }
.portada { background: ${color}; color: #fff; padding: 14mm 16mm 12mm; display: grid; grid-template-columns: 1fr 50mm; gap: 12mm; }
.portada .de { font-size: 10pt; opacity: .85; margin: 0 0 14mm; }
.portada h1 { font-size: 30pt; margin: 0 0 3mm; overflow-wrap: anywhere; }
.nota { display: flex; align-items: flex-end; gap: 5mm; margin-top: 12mm; }
.nota b { font-size: 78pt; line-height: .8; letter-spacing: -.04em; }
.nota span { font-size: 14pt; font-weight: 600; } .nota small { display: block; font-size: 10pt; font-weight: 400; opacity: .85; }
.movil { width: 50mm; height: 96mm; border-radius: 7mm; border: 1.6mm solid #111; overflow: hidden; background: #fff; }
.movil img { width: 100%; height: 100%; object-fit: cover; object-position: top; display: block; }
main { padding: 10mm 16mm 0; }
.areas { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6mm 8mm; margin-bottom: 9mm; }
.area { font-size: 10pt; } .area div { display: flex; justify-content: space-between; align-items: baseline; }
.area b { font-size: 17pt; }
.barra { height: 2.2mm; background: #e7eaee; border-radius: 2mm; margin-top: 1.5mm; overflow: hidden; } .barra i { display: block; height: 100%; border-radius: 2mm; }
h2 { font-size: 17pt; margin: 8mm 0 4mm; break-after: avoid; }
ol, ul { list-style: none; padding: 0; margin: 0; }
.empezar li { display: grid; grid-template-columns: 9mm 1fr; break-inside: avoid; margin-bottom: 4mm; counter-increment: n; }
.empezar li::before { content: counter(n); font: 700 17pt/1 "Bricolage Grotesque", sans-serif; color: ${color}; }
.empezar h3, .todo h3 { font-size: 12pt; margin: 0 0 1mm; } .empezar p, .todo p { margin: 0; color: #444a54; }
.todo li { break-inside: avoid; padding: 3.5mm 0; border-top: 1px solid #dde1e6; }
.todo .donde { font-size: 9pt; color: #6b717b; overflow-wrap: anywhere; }
.grupo { font: 600 10.5pt "Figtree", sans-serif; margin: 7mm 0 2mm; color: #6b717b; }
.bien li { padding: 1mm 0 1mm 7mm; position: relative; } .bien li::before { content: "✓"; position: absolute; left: 0; color: ${COLOR.bien}; font-weight: 700; }
footer { margin: 9mm 16mm 0; padding: 4mm 0 10mm; border-top: 1px solid #dde1e6; font-size: 9pt; color: #6b717b; }
.hoja { break-before: page; padding-top: 14mm; }
</style></head><body>
<section class="portada"><div>
  <p class="de">${marca.nombre ? `${esc(marca.nombre)} · ` : ""}${fecha}</p>
  <h1>${esc(host)}</h1>
  <p>Cómo está tu web hoy y qué le daría más visitas.</p>
  <div class="nota"><b>${e.nota}</b><span>${v.texto}<small>sobre 100 · ${e.paginas} ${e.paginas === 1 ? "página mirada" : "páginas miradas"}</small></span></div>
</div>${imagen ? `<div class="movil"><img src="${imagen}" alt="La web en un móvil"></div>` : ""}</section>
<main>
<section class="areas">${e.areas.map((a) => `<div class="area"><div><span>${a.nombre}</span><b style="color:${tono(a.nota)}">${a.nota}</b></div><div class="barra"><i style="width:${a.nota}%;background:${tono(a.nota)}"></i></div></div>`).join("")}</section>
${primeros.length ? `<h2>Por dónde empezar</h2><ol class="empezar">${primeros.map((h) => `<li><div><h3>${esc(mayuscula(h.que))}</h3><p>${esc(mayuscula(h.porque))}. <b>Arreglo:</b> ${esc(h.arreglo)}.</p></div></li>`).join("")}</ol>` : `<h2>No hay nada importante que arreglar</h2>`}
</main>
<main class="hoja">
${e.hallazgos.length ? `<h2 style="margin-top:0">Todo lo que se ha encontrado</h2>${(Object.keys(PESO) as (keyof typeof PESO)[]).map((p) => {
    const hs = e.hallazgos.filter((h) => h.peso === p);
    return hs.length ? `<p class="grupo">${PESO[p]}</p><ul class="todo">${hs.map(hallazgo).join("")}</ul>` : "";
  }).join("")}` : ""}
${e.bien.length ? `<h2>Lo que ya está bien</h2><ul class="bien">${e.bien.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>` : ""}
</main>
<footer>Cómo se ha hecho: se ha mirado la web (${e.paginas} ${e.paginas === 1 ? "página" : "páginas"}) con un navegador de móvil, sin tocar nada de la web. Cada apartado (${Object.values(AREAS).join(", ").toLowerCase().replace("google", "Google")}) empieza en 100 y baja por cada cosa encontrada: 35 puntos si es importante, 15 si conviene arreglarla y 6 si es un detalle. La nota es la media, pero con algo importante sin arreglar no pasa de 80 (con dos cosas, de 65, y con tres, de 50). No es una nota de Google ni una revisión legal.</footer>
</body></html>`;
}
