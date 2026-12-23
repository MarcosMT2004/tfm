// Ronda 9, función 4: varias webs examinadas, una al lado de otra (la de un posible cliente y las de su
// competencia), y la misma web antes y después de arreglarla. Solo junta exámenes ya hechos (puntuar.ts).
import { fuente, type Marca } from "../app/informe-pdf.js";
import { diaAqui } from "../app/mensual.js";
import { esc } from "../app/vista.js";
import { conTope, veredicto, type Examen, type Visita } from "./puntuar.js";

export interface NotaAnterior {
  fecha: string;
  nota: number;
  areas: { nombre: string; nota: number }[];
}
export type ExamenGuardado = Examen & { visita: Visita; historial?: NotaAnterior[] };

export const hostDeExamen = (e: Examen) => new URL(e.url).hostname.replace(/^www\./, "");

/** Lo que un dueño entiende y puede comprobar en su propia web. */
const TIENE: [string, (v: Visita) => boolean][] = [
  ["Tiene candado (https)", (v) => v.https],
  ["Cabe en la pantalla del móvil", (v) => v.paginas.every((p) => p.viewport && p.desborda <= 5)],
  ["Se puede llamar con un toque", (v) => v.paginas.some((p) => p.enlacesTel)],
  ["Pesa menos de 2,5 MB", (v) => v.paginas.every((p) => p.bytes <= 2.5 * 1048576)],
  ["Sale una foto al mandarla por WhatsApp", (v) => !!v.paginas[0]?.compartir],
  ["Le da a Google el horario y el teléfono", (v) => v.paginas.some((p) => p.negocio)],
  ["Título y descripción en todas las páginas", (v) => v.paginas.every((p) => p.titulo && p.descripcion)],
  ["Tiene aviso legal", (v) => /aviso.?legal|legal.?notice|t[eé]rminos|condiciones/i.test(v.paginas.flatMap((p) => p.enlaces).join("\n"))],
  ["No guarda cookies de otros sin permiso", (v) => v.paginas.every((p) => !p.cookiesDeFuera.length)],
];

export interface Comparacion {
  webs: { host: string; nota: number }[];
  areas: { nombre: string; notas: number[]; mejores: number[] }[];
  tiene: { que: string; cada: boolean[] }[];
  leFalta: string[]; // lo que tiene alguna de las otras y la primera no
}

export function compararWebs(es: ExamenGuardado[]): Comparacion {
  // las páginas que dan error no cuentan para lo demás, igual que en la nota (puntuar.ts)
  const visitas = es.map(({ visita: v }) => ({ ...v, paginas: v.paginas.filter((p) => p.estado < 400) }));
  const tiene = TIENE.map(([que, mira]) => ({ que, cada: visitas.map((v) => v.paginas.length > 0 && mira(v)) }));
  return {
    webs: es.map((e) => ({ host: hostDeExamen(e), nota: e.nota })),
    areas: es[0].areas.map((a, i) => {
      const notas = es.map((e) => e.areas[i].nota);
      const mejor = Math.max(...notas);
      return { nombre: a.nombre, notas, mejores: notas.every((n) => n === mejor) ? [] : notas.flatMap((n, j) => (n === mejor ? [j] : [])) };
    }),
    tiene,
    leFalta: tiene.filter((t) => !t.cada[0] && t.cada.some(Boolean)).map((t) => t.que),
  };
}

/** Las notas de antes. Si se repite el mismo día, se guarda solo la última (se suele repetir tras cada arreglo). */
export function conHistorial(anterior: ExamenGuardado | undefined, nuevo: Examen): NotaAnterior[] {
  if (!anterior) return [];
  const antes = anterior.historial ?? [];
  if (diaAqui(anterior.fecha) === diaAqui(nuevo.fecha)) return antes;
  return [...antes, { fecha: anterior.fecha, nota: conTope(anterior.nota, anterior.hallazgos), areas: anterior.areas.map(({ nombre, nota }) => ({ nombre, nota })) }].slice(-20);
}

const COLOR = { bien: "#1d7a46", aviso: "#b26a00", mal: "#c0362c" };

export function htmlDeLaComparacion(c: Comparacion, marca: Marca, cuando: string): string {
  const color = /^#[0-9a-f]{6}$/i.test(marca.color ?? "") ? marca.color! : "#00463c";
  const fecha = new Date(cuando).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Madrid" });
  const tono = (n: number) => COLOR[veredicto(n).tono];
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>Comparación de ${esc(c.webs[0].host)}</title>
<style>
@font-face { font-family: "Figtree"; src: ${fuente("figtree.woff2")}; font-weight: 300 900; }
@font-face { font-family: "Bricolage Grotesque"; src: ${fuente("bricolage-grotesque.woff2")}; font-weight: 200 800; }
@page { margin: 10mm 0; } @page :first { margin-top: 0; }
* { box-sizing: border-box; } body { font: 10.5pt/1.45 "Figtree", sans-serif; color: #1b1d21; margin: 0; }
h1, h2, .n { font-family: "Bricolage Grotesque", sans-serif; line-height: 1.1; }
.portada { background: ${color}; color: #fff; padding: 13mm 16mm 11mm; } .portada p { margin: 0; opacity: .88; } .portada h1 { font-size: 28pt; margin: 8mm 0 2mm; overflow-wrap: anywhere; }
main { padding: 6mm 16mm 4mm; } table { width: 100%; border-collapse: collapse; table-layout: fixed; }
th, td { padding: 1.7mm 2mm; border-bottom: 1px solid #dde1e6; text-align: center; overflow-wrap: anywhere; } th:first-child { width: 34%; text-align: left; font-weight: 400; }
thead th { font-weight: 700; vertical-align: bottom; } td:nth-child(2), thead th:nth-child(2) { background: #f1f3f5; }
tr, li { break-inside: avoid; } .n { font-size: 14pt; font-weight: 650; } .total .n { font-size: 30pt; } .no { color: ${COLOR.mal}; } .si { color: ${COLOR.bien}; font-weight: 700; }
h2 { font-size: 16pt; margin: 8mm 0 3mm; } li { margin-bottom: 1.5mm; } footer { padding: 0 16mm; font-size: 9pt; color: #6b717b; }
</style></head><body>
<section class="portada"><p>${marca.nombre ? `${esc(marca.nombre)} · ` : ""}${fecha}</p><h1>${esc(c.webs[0].host)}</h1><p>Tu web al lado de ${c.webs.length === 2 ? "otra" : `otras ${c.webs.length - 1}`} como la tuya.</p></section>
<main><table><thead><tr><th></th>${c.webs.map((w) => `<th>${esc(w.host)}</th>`).join("")}</tr></thead><tbody>
<tr class="total"><th>Nota sobre 100</th>${c.webs.map((w) => `<td><span class="n" style="color:${tono(w.nota)}">${w.nota}</span></td>`).join("")}</tr>
${c.areas.map((a) => `<tr><th>${a.nombre}</th>${a.notas.map((n) => `<td><span class="n" style="color:${tono(n)}">${n}</span></td>`).join("")}</tr>`).join("")}
${c.tiene.map((t) => `<tr><th>${t.que}</th>${t.cada.map((x) => `<td class="${x ? "si" : "no"}">${x ? "Sí" : "No"}</td>`).join("")}</tr>`).join("")}
</tbody></table>
${c.leFalta.length ? `<h2>Lo que otras tienen y la tuya no</h2><ul>${c.leFalta.map((t) => `<li>${t}</li>`).join("")}</ul>` : ""}</main>
<footer>Todas se han mirado igual, con un navegador de móvil y sin tocar nada. No es una nota de Google ni una revisión legal.</footer>
</body></html>`;
}
