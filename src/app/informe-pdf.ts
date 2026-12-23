// Mejora 4 de la ronda 6 (2026-12-16): el informe del mes que se manda solo, con la marca de Marcos.
//
// El informe ya existía (mensual.ts), pero había que abrir la app e imprimirlo. ManageWP o WP Umbrella lo
// mandan solos cada mes con el logo de la agencia: es lo que justifica cobrar el mantenimiento. Aquí:
//   - htmlDelInforme: el Markdown del informe como una página para imprimir, con el nombre, el color y el
//     logo de Marcos («marca» en .guardian.json).
//   - pdfDelInforme: esa página en PDF, con el mismo navegador que ya usa el Guardián (Playwright).
//   - El flujo plantillas/informe-mes.yml lo hace el día 1 de cada mes y lo manda por correo.
import { existsSync, readFileSync } from "node:fs";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import type { Cifra } from "./mensual.js";
import { esc, markdown } from "./vista.js";

export interface Marca {
  /** Quién firma el informe (el estudio de Marcos). */
  nombre?: string;
  /** Logo, relativo a la carpeta de la web (p. ej. .guardian/logo.png). */
  logo?: string;
  /** Color de la marca, en #rrggbb. */
  color?: string;
}

/** «2027-01-01» → «2026-12»: el día 1 se manda el informe del mes que acaba de terminar. */
export function mesAnterior(hoy: Date): string {
  const d = new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth() - 1, 1));
  return d.toISOString().slice(0, 7);
}

const TIPOS: Record<string, string> = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".svg": "image/svg+xml", ".webp": "image/webp" };
const FUENTES = fileURLToPath(new URL("./estatico/fuentes/", import.meta.url));
/** Una letra de la app dentro del propio documento (así el PDF no depende de nada). */
export const fuente = (archivo: string) => {
  const ruta = join(FUENTES, archivo);
  return existsSync(ruta) ? `url(data:font/woff2;base64,${readFileSync(ruta).toString("base64")}) format("woff2")` : "local(sans-serif)";
};

/** El logo como data: (así el PDF no depende de nada de fuera). Solo dentro de la carpeta de la web. */
function logoEnLinea(logo: string | undefined, carpeta: string): string | undefined {
  if (!logo) return undefined;
  const ruta = resolve(carpeta, logo);
  if (!ruta.startsWith(resolve(carpeta) + sep) || !existsSync(ruta) || !TIPOS[extname(ruta).toLowerCase()]) return undefined;
  return `data:${TIPOS[extname(ruta).toLowerCase()]};base64,${readFileSync(ruta).toString("base64")}`;
}

/** La página del informe, lista para imprimir en A4. `carpeta`: donde está la web (para el logo). El título («# …»)
 * y la línea que le sigue (el nombre de la web) van en la banda de color, con las cifras del mes si las hay. */
export function htmlDelInforme(md: string, marca: Marca, carpeta: string, cifras: Cifra[] = []): string {
  const color = /^#[0-9a-f]{6}$/i.test(marca.color ?? "") ? marca.color! : "#00463c";
  const logo = logoEnLinea(marca.logo, carpeta);
  const nombre = esc(marca.nombre ?? "");
  const [, titulo = "Informe del mes", web = "", resto = md] = md.match(/^# (.+)\n+(?![#-])(.+)(?:\n([^]*))?$/) ?? [];
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>${esc(titulo)}</title>
<style>
@font-face { font-family: "Figtree"; src: ${fuente("figtree.woff2")}; font-weight: 300 900; }
@font-face { font-family: "Bricolage Grotesque"; src: ${fuente("bricolage-grotesque.woff2")}; font-weight: 200 800; }
@page { size: A4; margin: 14mm 0; } @page :first { margin-top: 0; }
:root { --marca: ${color}; }
* { box-sizing: border-box; }
body { font: 11pt/1.5 "Figtree", sans-serif; color: #1b1d21; margin: 0; }
h1, h2, h3, .cifras b { font-family: "Bricolage Grotesque", sans-serif; line-height: 1.12; }
.portada { background: var(--marca); color: #fff; padding: 12mm 16mm 10mm; }
.portada p { margin: 0; } .portada .firma { display: flex; align-items: center; gap: 4mm; min-height: 6mm; }
.portada img { max-height: 12mm; max-width: 45mm; padding: 1.5mm; border-radius: 2mm; background: #fff; }
.portada h1 { font-size: 32pt; letter-spacing: -.02em; margin: 8mm 0 2mm; }
.cifras { display: flex; gap: 12mm; margin: 9mm 0 0; padding: 0; list-style: none; } .cifras li { max-width: 48mm; line-height: 1.3; } .cifras b { display: block; font-size: 38pt; margin-bottom: 1mm; }
main { padding: 8mm 16mm 0; }
main p { margin: 0 0 2mm; } main h2, main h3 { font-size: 15pt; margin: 8mm 0 2mm; break-after: avoid; }
main ul { list-style: none; margin: 0; padding: 0; } main li { padding: 2.2mm 0; border-top: 1px solid #dde1e6; break-inside: avoid; overflow-wrap: anywhere; }
footer { margin: 9mm 16mm 0; font-size: 9pt; color: #5b616b; }
@media screen and (max-width: 560px) { .portada { padding: 24px 20px; } .portada h1 { font-size: 26px; margin: 12px 0 4px; } .cifras { flex-wrap: wrap; gap: 16px 24px; margin-top: 20px; } .cifras li { max-width: 40%; } .cifras b { font-size: 32px; } main { padding: 8px 20px 0; } footer { margin: 24px 20px; } }
</style></head>
<body>
<section class="portada"><p class="firma">${logo ? `<img src="${logo}" alt="">` : ""}<span>${nombre}</span></p><h1>${esc(titulo)}</h1><p>${esc(web)}</p>
${cifras.length ? `<ul class="cifras">${cifras.map((c) => `<li><b>${c.n}</b>${esc(c.que)}</li>`).join("")}</ul>` : ""}</section>
<main>${markdown(resto).toString()}</main>
<footer>Informe preparado automáticamente por el Guardián${nombre ? ` de ${nombre}` : ""}: revisa cada cambio de tu web antes de publicarlo.</footer>
</body></html>`;
}

/** Guarda la página como PDF (A4) con Chromium. */
export async function pdfDelInforme(html: string, salida: string, margen = { top: "18mm", bottom: "18mm", left: "16mm", right: "16mm" }, papel: "A4" | "A5" = "A4"): Promise<void> {
  const { chromium } = await import("playwright");
  const navegador = await chromium.launch();
  try {
    const pagina = await navegador.newPage();
    await pagina.setContent(html, { waitUntil: "load" });
    await pagina.pdf({ path: salida, format: papel, printBackground: true, margin: margen });
  } finally {
    await navegador.close();
  }
}
