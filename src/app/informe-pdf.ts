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
import { markdown } from "./vista.js";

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

/** La página del informe, lista para imprimir en A4. `carpeta`: donde está la web (para el logo). */
export function htmlDelInforme(md: string, marca: Marca, carpeta: string): string {
  const color = /^#[0-9a-f]{6}$/i.test(marca.color ?? "") ? marca.color! : "#00463c";
  const logo = logoEnLinea(marca.logo, carpeta);
  const nombre = markdown(marca.nombre ?? "").toString().replace(/^<p>|<\/p>$/g, "");
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>Informe del mes</title>
<style>
@font-face { font-family: "Figtree"; src: ${fuente("figtree.woff2")}; font-weight: 300 900; }
@font-face { font-family: "Bricolage Grotesque"; src: ${fuente("bricolage-grotesque.woff2")}; font-weight: 200 800; }
@page { size: A4; margin: 18mm 16mm; }
:root { --marca: ${color}; }
body { font: 11pt/1.55 "Figtree", sans-serif; color: #1b1d21; margin: 0; }
header { display: flex; align-items: center; justify-content: space-between; gap: 16px; border-bottom: 3px solid var(--marca); padding-bottom: 10px; margin-bottom: 18px; }
header img { max-height: 44px; max-width: 160px; }
header .firma { font: 600 10pt "Figtree", sans-serif; color: var(--marca); }
h2 { font-family: "Bricolage Grotesque", sans-serif; color: var(--marca); line-height: 1.2; }
h2:first-of-type { font-size: 22pt; margin: 0 0 6px; border: 0; padding: 0; }
h2 { font-size: 13pt; margin: 22px 0 6px; padding-top: 8px; border-top: 1px solid #dde1e6; }
ul { padding-left: 18px; } li { margin: 3px 0; break-inside: avoid; }
strong { color: #0b0c0e; }
footer { margin-top: 28px; font-size: 9pt; color: #5b616b; border-top: 1px solid #dde1e6; padding-top: 8px; }
</style></head>
<body>
<header>${logo ? `<img src="${logo}" alt="">` : "<span></span>"}<span class="firma">${nombre}</span></header>
${markdown(md).toString()}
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
