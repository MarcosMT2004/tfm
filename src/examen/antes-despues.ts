// «Antes y después» de una web (ronda 17): para enseñarle al cliente lo que ha ganado con el trabajo. Compara el
// primer examen que se le hizo con el último. Los dos se vuelven a puntuar aquí con las reglas de hoy, a partir de
// lo que se midió cada día: si las reglas cambian entre medias, la mejora sigue siendo de la web y no de la regla.
import { copyFileSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fuente, type Marca } from "../app/informe-pdf.js";
import { esc } from "../app/vista.js";
import { ACCESIBILIDAD, puntuar, veredicto, type Examen, type Hallazgo, type Visita } from "./puntuar.js";

/** Antes de guardar un examen nuevo: el primero se aparta entero, con su captura. Los siguientes no lo pisan. */
export function guardarElPrimero(carpeta: string): void {
  if (!existsSync(join(carpeta, "examen.json")) || existsSync(join(carpeta, "antes.json"))) return;
  if (existsSync(join(carpeta, "movil.jpg"))) copyFileSync(join(carpeta, "movil.jpg"), join(carpeta, "antes.jpg"));
  copyFileSync(join(carpeta, "examen.json"), join(carpeta, "antes.json"));
}

/** Cada cosa que puede encontrar el examen, dicha cuando ya está arreglada. */
const ARREGLADO: Record<string, string> = {
  portada: "La web se abre",
  caidas: "Ninguna de las páginas miradas da error",
  enlaces: "Los enlaces llevan a su sitio",
  archivos: "Se cargan todas las fotos, letras y estilos",
  errores: "Se abre sin fallos de programación",
  candado: "Tiene candado: el navegador ya no dice «No es seguro»",
  "sin-redirigir": "Se abre siempre con candado",
  "candado-caduca": "El candado está renovado",
  "dominio-caduca": "El dominio está renovado",
  anio: "El año del pie está al día",
  "sin-movil": "Está preparada para el móvil",
  desborda: "En el móvil ya no hay que moverla de lado",
  telefono: "Se puede llamar con un toque",
  peso: "Pesa poco: se abre aunque haya mala cobertura",
  "fotos-grandes": "Las fotos se bajan al tamaño justo",
  lentas: "Las páginas cargan en menos de 4 segundos",
  noindex: "Google ya puede enseñarla",
  "sin-titulo": "Todas las páginas tienen título",
  "titulo-repetido": "Cada página tiene su propio título",
  "sin-descripcion": "Todas las páginas tienen descripción para Google",
  "sin-h1": "Cada página tiene su título principal",
  sitemap: "Google tiene el mapa de la web",
  negocio: "Google recibe los datos del negocio",
  compartir: "Al mandarla por WhatsApp sale una foto",
  "aviso-legal": "Tiene aviso legal",
  privacidad: "Tiene política de privacidad",
  cookies: "No guarda cookies de otras empresas sin permiso",
  seguimiento: "No sigue a las visitas sin preguntar",
  "fotos-sin-alt": "Las fotos llevan descripción",
  idioma: "Dice en qué idioma está",
  lector: "Se usa mejor con un lector de pantalla",
};
export const fraseArreglado = (id: string): string | undefined => ARREGLADO[id] ?? (id === "axe-meta-viewport" ? "Se puede ampliar con los dedos" : ACCESIBILIDAD[id.slice(4)] && `Ya no hay ${ACCESIBILIDAD[id.slice(4)][0]}`);

export interface AntesDespues {
  antes: Examen;
  ahora: Examen;
  arreglado: Hallazgo[]; // estaba y ya no está
  mejorado: { antes: Hallazgo; ahora: Hallazgo }[]; // sigue, pero menos
  queda: Hallazgo[]; // sigue igual o es nuevo
}

const PESO = { importante: 3, medio: 2, detalle: 1 };
const primerNumero = (t: string) => Number(t.match(/\d+(?:,\d+)?/)?.[0].replace(",", ".") ?? NaN);
/** ¿Es la misma cosa, pero menos? Pesa menos en la nota, o el número que lleva («8 fotos…») es menor. */
const menos = (a: Hallazgo, b: Hallazgo) => PESO[b.peso] < PESO[a.peso] || (PESO[b.peso] === PESO[a.peso] && !/caduca|anio/.test(a.id) && primerNumero(b.que) < primerNumero(a.que));

export function compararAntes(antes: Visita, ahora: Visita): AntesDespues {
  const a = puntuar(antes);
  const b = puntuar(ahora);
  const seAbre = b.paginas > 0; // si hoy no se abre la portada, no se ha mirado nada: no se puede dar nada por arreglado
  // hay cosas que desaparecen sin arreglarse: quitar el teléfono no es poder llamar, ni quitar el formulario tener política
  const deVerdad: Record<string, () => boolean> = {
    telefono: () => ahora.paginas.some((p) => p.enlacesTel > 0),
    privacidad: () => ahora.paginas.some((p) => p.formularios > 0),
  };
  const sigue = (h: Hallazgo) => b.hallazgos.find((x) => x.id === h.id);
  const mejorado = a.hallazgos.flatMap((h) => {
    const hoy = sigue(h);
    return hoy && menos(h, hoy) ? [{ antes: h, ahora: hoy }] : [];
  });
  return {
    antes: a,
    ahora: b,
    arreglado: seAbre ? a.hallazgos.filter((h) => !sigue(h) && (deVerdad[h.id]?.() ?? true)) : [],
    mejorado,
    queda: b.hallazgos.filter((h) => !mejorado.some((m) => m.ahora === h)),
  };
}

const COLOR = { bien: "#1d7a46", aviso: "#b26a00", mal: "#c0362c" };
const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const dia = (iso: string) => new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Madrid" });
const foto = (ruta?: string) => (ruta && existsSync(ruta) ? `<img src="data:image/jpeg;base64,${readFileSync(ruta).toString("base64")}" alt="">` : "");

export function htmlDelAntes(c: AntesDespues, marca: Marca, o: { hecho?: string; queda?: boolean; fotos?: { antes: string; ahora: string } } = {}): string {
  const color = /^#[0-9a-f]{6}$/i.test(marca.color ?? "") ? marca.color! : "#00463c";
  const host = new URL(c.ahora.url).hostname.replace(/^www\./, "");
  const hecho = (o.hecho ?? "").split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 12);
  const movil = (titulo: string, e: Examen, ruta?: string) => `<figure><div class="movil">${foto(ruta)}</div><figcaption><span>${titulo}</span><b>${e.nota}</b><small>sobre 100<br>${dia(e.fecha)}</small></figcaption></figure>`;
  const areas = c.ahora.areas.map((x, i) => ({ nombre: x.nombre, antes: c.antes.areas[i].nota, ahora: x.nota }));
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>Antes y después de ${esc(host)}</title>
<style>
@font-face { font-family: "Figtree"; src: ${fuente("figtree.woff2")}; font-weight: 300 900; }
@font-face { font-family: "Bricolage Grotesque"; src: ${fuente("bricolage-grotesque.woff2")}; font-weight: 200 800; }
* { box-sizing: border-box; }
body { font: 10.5pt/1.5 "Figtree", sans-serif; color: #1b1d21; margin: 0; }
h1, h2, h3, figcaption b, .area b { font-family: "Bricolage Grotesque", sans-serif; line-height: 1.15; }
.portada { background: ${color}; color: #fff; padding: 13mm 16mm 0; }
.portada .de { font-size: 10pt; opacity: .85; margin: 0 0 7mm; }
.portada h1 { font-size: 30pt; margin: 0; overflow-wrap: anywhere; }
.portada > p:last-of-type { margin: 2mm 0 9mm; font-size: 12pt; }
.dos { display: grid; grid-template-columns: 1fr 1fr; gap: 8mm; }
figure { margin: 0; display: grid; grid-template-columns: 44mm 1fr; gap: 6mm; align-items: center; }
.movil { width: 44mm; height: 78mm; border-radius: 6mm 6mm 0 0; border: 1.4mm solid #111; border-bottom: 0; overflow: hidden; background: #fff; align-self: end; }
.movil img { width: 100%; height: 100%; object-fit: cover; object-position: top; display: block; }
figcaption span { font-size: 13pt; font-weight: 600; display: block; } figcaption b { font-size: 46pt; line-height: 1; letter-spacing: -.03em; display: block; } figcaption small { font-size: 9pt; opacity: .85; line-height: 1.35; display: block; }
figure:first-child figcaption { opacity: .75; }
main { padding: 9mm 16mm 0; }
h2 { font-size: 17pt; margin: 8mm 0 4mm; break-after: avoid; } h2:first-child { margin-top: 0; }
ul { list-style: none; padding: 0; margin: 0; }
.hecho li, .arreglado li { position: relative; padding-left: 7mm; break-inside: avoid; }
.hecho li { font-size: 12pt; margin-bottom: 1.5mm; }
.hecho li::before, .arreglado li::before { content: "✓"; position: absolute; left: 0; color: ${COLOR.bien}; font-weight: 700; }
.arreglado { display: grid; grid-template-columns: 1fr 1fr; gap: 4.5mm 9mm; }
.arreglado h3 { font-size: 11.5pt; margin: 0 0 .5mm; } .arreglado p { margin: 0; font-size: 9.5pt; color: #5b626d; }
table { width: 100%; border-collapse: collapse; } th, td { text-align: left; padding: 2.5mm 4mm 2.5mm 0; border-top: 1px solid #dde1e6; width: 50%; vertical-align: top; } th { font-weight: 600; border: 0; color: #5b626d; }
tr { break-inside: avoid; } td:first-child { color: #5b626d; } td:last-child { font-weight: 600; }
.areas { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5mm 8mm; break-inside: avoid; }
.area div { display: flex; justify-content: space-between; align-items: baseline; } .area small { color: #5b626d; font-size: 10.5pt; } .area b { font-size: 16pt; }
.barra { height: 2.2mm; background: #e7eaee; border-radius: 2mm; margin-top: 1.5mm; overflow: hidden; } .barra i { display: block; height: 100%; border-radius: 2mm; }
.queda li { padding: 2mm 0; border-top: 1px solid #dde1e6; break-inside: avoid; }
footer { margin: 9mm 16mm 0; padding: 4mm 0 10mm; border-top: 1px solid #dde1e6; font-size: 9pt; color: #6b717b; }
@page { margin: 12mm 0; } @page :first { margin-top: 0; }
</style></head><body>
<section class="portada">
  <p class="de">${marca.nombre ? `${esc(marca.nombre)} · ` : ""}${dia(c.ahora.fecha)}</p>
  <h1>${esc(host)}</h1><p>Tu web, antes y después.</p>
  <div class="dos">${movil("Antes", c.antes, o.fotos?.antes)}${movil("Ahora", c.ahora, o.fotos?.ahora)}</div>
</section>
<main>
${hecho.length ? `<h2>Lo que se ha hecho</h2><ul class="hecho">${hecho.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>` : ""}
${c.arreglado.length ? `<h2>Lo que ya no falla</h2><ul class="arreglado">${c.arreglado.map((h) => `<li><h3>${esc(fraseArreglado(h.id) ?? mayuscula(h.que))}</h3><p>Antes: ${esc(h.que)}.</p></li>`).join("")}</ul>` : ""}
${c.mejorado.length ? `<h2>Lo que ha mejorado</h2><table><tr><th>Antes</th><th>Ahora</th></tr>${c.mejorado.map((m) => `<tr><td>${esc(mayuscula(m.antes.que))}</td><td>${esc(mayuscula(m.ahora.que))}</td></tr>`).join("")}</table>` : ""}
<h2>Apartado por apartado</h2>
<section class="areas">${areas.map((a) => `<div class="area"><div><span>${a.nombre}</span><span>${a.antes !== a.ahora ? `<small>${a.antes} → </small>` : ""}<b style="color:${COLOR[veredicto(a.ahora).tono]}">${a.ahora}</b></span></div><div class="barra"><i style="width:${a.ahora}%;background:${COLOR[veredicto(a.ahora).tono]}"></i></div></div>`).join("")}</section>
${o.queda && c.queda.length ? `<h2>Lo que queda</h2><ul class="queda">${c.queda.map((h) => `<li><b>${esc(mayuscula(h.que))}.</b> ${esc(mayuscula(h.arreglo))}.</li>`).join("")}</ul>` : ""}
</main>
<footer>Las dos veces se ha mirado igual: con un navegador de móvil, como un visitante, y con las mismas reglas. No es una nota de Google ni una revisión legal.</footer>
</body></html>`;
}
