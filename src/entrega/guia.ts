// La guía que se le da al cliente con su web: cómo entrar, los tres pasos y, campo a campo, dónde sale cada
// cosa (las capturas las hace mapa.ts). Una web se entrega enseñando solo lo que el cliente va a hacer.
import { existsSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { fuente, type Marca } from "../app/informe-pdf.js";
import type { FichaCampo } from "../cliente-torpe/mapa.js";

export interface DatosGuia {
  nombre: string;
  panel: string;
  web?: string;
  botones: boolean; // ¿el panel tiene «Deshacer» y «Volver a revisar»?
  marca: Marca;
  contacto?: string;
  carpeta: string; // donde están las capturas
  secciones: { seccion: string; campos: FichaCampo[] }[];
}

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const nombrePagina = (p: string) => (/^index\.html$/.test(p) ? "la portada" : p.replace(/(\/index)?\.html$/, "").replace(/[-_/]+/g, " "));

export function htmlDeLaGuia(d: DatosGuia): string {
  const color = /^#[0-9a-f]{6}$/i.test(d.marca.color ?? "") ? d.marca.color! : "#00463c";
  const foto = (archivo: string | undefined) => {
    const ruta = archivo && join(d.carpeta, basename(archivo));
    return ruta && existsSync(ruta) ? `<img src="data:image/jpeg;base64,${readFileSync(ruta).toString("base64")}" alt="">` : "";
  };
  const campo = (c: FichaCampo) => `<article><h3>${esc(c.etiqueta)}</h3><p>${esc(c.que)}${c.limite ? ` · <b>${esc(c.limite)}</b>` : ""}${c.donde.length ? `<br>Sale en ${esc([...new Set(c.donde.map((x) => nombrePagina(x.pagina)))].join(", "))}` : ""}</p>${foto(c.donde.find((x) => x.captura)?.captura)}</article>`;
  // un campo que no se ve en la web solo despista a quien empieza
  const secciones = d.secciones.map((s) => ({ ...s, campos: s.campos.filter((c) => c.donde.length) })).filter((s) => s.campos.length);
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>Cómo cambiar tu web · ${esc(d.nombre)}</title>
<style>
@font-face { font-family: "Figtree"; src: ${fuente("figtree.woff2")}; font-weight: 300 900; }
@font-face { font-family: "Bricolage Grotesque"; src: ${fuente("bricolage-grotesque.woff2")}; font-weight: 200 800; }
@page { size: A4; margin: 14mm 0; } @page :first { margin-top: 0; }
* { box-sizing: border-box; }
body { font: 11pt/1.5 "Figtree", sans-serif; color: #1b1d21; margin: 0; }
h1, h2, h3, .pasos b { font-family: "Bricolage Grotesque", sans-serif; line-height: 1.12; }
.portada { background: ${color}; color: #fff; padding: 15mm 18mm 12mm; }
.portada p { margin: 0; } .portada .de { opacity: .85; margin-bottom: 13mm; }
.portada h1 { font-size: 38pt; margin: 0 0 4mm; letter-spacing: -.02em; }
.portada .panel { display: inline-block; margin-top: 9mm; padding: 4mm 7mm; border-radius: 3mm; background: #fff; color: #111; font-weight: 700; text-decoration: none; }
.portada small { display: block; margin-top: 3mm; opacity: .85; overflow-wrap: anywhere; }
main { padding: 9mm 18mm 0; }
.pasos { list-style: none; margin: 0 0 8mm; padding: 0; display: grid; grid-template-columns: repeat(3, 1fr); gap: 7mm; }
.pasos b { display: block; font-size: 34pt; color: ${color}; } .pasos strong { display: block; font-size: 13pt; margin: 2mm 0 1mm; }
h2 { font-size: 18pt; margin: 6mm 0 2mm; break-after: avoid; }
.apuro { background: #f1f3f5; border-radius: 3mm; padding: 5mm 7mm; break-inside: avoid; } .apuro h2 { margin-top: 0; font-size: 15pt; }
.apuro p { margin: 0 0 2mm; } .apuro p:last-child { margin: 0; }
.campos { break-before: page; padding-top: 0; }
ul { margin: 0; padding-left: 6mm; }
.campos section { display: grid; grid-template-columns: 1fr 1fr; gap: 0 8mm; } .campos h2 { grid-column: 1 / -1; }
article { break-inside: avoid; padding: 4mm 0 5mm; border-top: 1px solid #dde1e6; }
article h3 { font-size: 13pt; margin: 0 0 1mm; } article p { margin: 0 0 3mm; color: #444a54; }
article img { display: block; width: 100%; border: 1px solid #dde1e6; border-radius: 2mm; }
</style></head><body>
<section class="portada">
  <p class="de">${d.marca.nombre ? esc(d.marca.nombre) : ""}</p>
  <h1>Cómo cambiar tu web</h1>
  <p>${esc(d.nombre)}${d.web ? ` · ${esc(d.web.replace(/^https?:\/\/(www\.)?|\/$/g, ""))}` : ""}</p>
  <a class="panel" href="${esc(d.panel)}">Abrir mi panel</a>
  <small>${esc(d.panel)}</small>
</section>
<main>
  <ol class="pasos">
    <li><b>1</b><strong>Entra</strong>Abre tu panel con el enlace de arriba y guárdalo en favoritos. Es siempre el mismo.</li>
    <li><b>2</b><strong>Cambia</strong>Elige el apartado, escribe y pulsa «Save» (guardar). Cuando el botón se queda gris, ya está guardado.</li>
    <li><b>3</b><strong>Espera 5 minutos</strong>Tu cambio se revisa solo y, si todo está bien, sale en la web.</li>
  </ol>
  <div class="apuro"><h2>Puedes probar sin miedo</h2>
  <p>Antes de publicar, un programa comprueba tu cambio. Si algo rompe la web, no se publica: sigue como estaba y te decimos qué corregir. Si solo se ve raro, se publica y te avisamos.</p>
  ${d.botones ? "<p>En el menú de tu panel, en «Acciones», tienes dos botones. <b>Deshacer mi último cambio</b> deja las cosas como estaban antes de guardar. <b>Volver a revisar mi web</b> lo comprueba otra vez.</p>" : ""}</div>
  <h2>Consejos</h2>
  <ul><li>Las fotos del móvil valen tal cual. Mejor horizontales que verticales.</li><li>Los textos, cortos. Si pegas desde Word, repásalo antes de guardar.</li><li>Si cambias un teléfono o un horario, mira que no salga también en otro apartado.</li></ul>
  ${d.contacto ? `<h2>¿Necesitas ayuda?</h2><p>${esc(d.contacto)}</p>` : ""}
</main>
${secciones.length ? `<main class="campos">${secciones.map((s, i) => `<section><h2${i ? "" : ' style="margin-top:0"'}>${esc(s.seccion)}</h2>${s.campos.map(campo).join("")}</section>`).join("")}</main>` : ""}
</body></html>`;
}
