// «Presupuesto» (ronda 11, función 2): del examen de una web a una hoja con lo que se arregla y lo que cuesta.
// Los precios los pone Marcos; aquí solo se suman. Las cuentas van en céntimos enteros: con decimales,
// 0,1 + 0,2 no da 0,3 y un total puede bailar un céntimo.
import { fuente } from "../app/informe-pdf.js";
import { esc } from "../app/vista.js";
import type { Peso } from "../examen/puntuar.js";

export interface Partida {
  que: string;
  porque?: string;
  arreglo?: string;
  horas: number;
}
export interface Presupuesto {
  host: string;
  nota: number;
  cliente?: string;
  marca?: string;
  color: string;
  fecha: string;
  dias: number; // cuánto vale el precio
  precio: number; // euros por hora
  iva: number; // 21, 0…
  partidas: Partida[];
  cuota: number; // euros al mes; 0 es que no hay
}

/** Unas horas para empezar; Marcos las cambia en la pantalla. */
export const horasDeEntrada = (p: Peso): number => ({ importante: 3, medio: 1.5, detalle: 0.5 })[p];

/** ¿El punto separa los miles? «1.200» son mil doscientos; «12.5», doce y medio. */
export const conMiles = (t: string) => /^\d{1,3}(\.\d{3})+$/.test(t);
/** «1.250,50», «1250.5» o «1,5». Lo que no es un número positivo no vale. */
export function leerNumero(t: string | undefined): number | undefined {
  const s = (t ?? "").trim().replace(/\s|€/g, "");
  const n = Number(s.includes(",") || conMiles(s) ? s.replace(/\./g, "").replace(",", ".") : s);
  return s && Number.isFinite(n) && n >= 0 ? n : undefined;
}

export const euros = (centimos: number): string => `${(centimos / 100).toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: "always" } as Intl.NumberFormatOptions)} €`;

export function cuentas(partidas: { que: string; horas: number }[], precio: number, iva: number): { lineas: number[]; base: number; iva: number; total: number; horas: number } {
  const lineas = partidas.map((p) => Math.round(p.horas * precio * 100));
  const base = lineas.reduce((a, b) => a + b, 0);
  const impuesto = Math.round((base * iva) / 100);
  return { lineas, base, iva: impuesto, total: base + impuesto, horas: Math.round(partidas.reduce((n, p) => n + p.horas, 0) * 100) / 100 };
}

/** Lo que se cobra en la cuota: lo que hace el Guardián y un cambio pequeño a mano, igual que en el contrato. */
const CADA_MES = ["Un panel para que cambies tú los textos y las fotos", "Cada cambio se revisa antes de publicarse: si algo se rompe, no sale", "Vigilancia diaria de que la web se abre y una revisión a fondo cada semana", "Copia de todo lo anterior, para volver atrás cualquier día", "Un informe al mes con lo que se ha cambiado", "Un cambio pequeño al mes que no puedas hacer tú desde el panel"];

export const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
export const dia = (d: Date) => d.toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Madrid" });

/** El principio de cualquier presupuesto: las letras, los colores y cómo se imprime. */
export const cabecera = (color: string, titulo: string) => `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>${titulo}</title>
<style>
@font-face { font-family: "Figtree"; src: ${fuente("figtree.woff2")}; font-weight: 300 900; }
@font-face { font-family: "Bricolage Grotesque"; src: ${fuente("bricolage-grotesque.woff2")}; font-weight: 200 800; }
@page { size: A4; margin: 10mm 0; } @page :first { margin-top: 0; }
* { box-sizing: border-box; }
body { font: 10.5pt/1.5 "Figtree", sans-serif; color: #1b1d21; margin: 0; }
h1, h2, h3, .total b { font-family: "Bricolage Grotesque", sans-serif; line-height: 1.12; }
.portada { background: ${color}; color: #fff; padding: 12mm 16mm 9mm; }
.portada p { margin: 0; opacity: .9; } .portada h1 { font-size: 34pt; letter-spacing: -.02em; margin: 8mm 0 3mm; overflow-wrap: anywhere; }
main { padding: 9mm 16mm 0; }
h2 { font-size: 17pt; margin: 0 0 3mm; break-after: avoid; }
ul { list-style: none; margin: 0; padding: 0; }
.partidas li { display: grid; grid-template-columns: 1fr 30mm; gap: 8mm; padding: 4mm 0; border-top: 1px solid #dde1e6; break-inside: avoid; }
.partidas h3 { font-size: 12pt; margin: 0 0 1mm; } .partidas p { margin: 0; color: #444a54; }
.partidas b { text-align: right; font-size: 12pt; font-variant-numeric: tabular-nums; }
.incluye { columns: 2; column-gap: 10mm; margin-bottom: 9mm; } .incluye li { position: relative; padding: 1mm 0 1mm 7mm; break-inside: avoid; } .incluye li::before { content: ""; position: absolute; left: 0; top: 2.6mm; width: 3.4mm; height: 1.7mm; border: solid ${color}; border-width: 0 0 .7mm .7mm; rotate: -45deg; }
.portada:has(+ .nueva) { padding: 9mm 16mm 7mm; } .portada:has(+ .nueva) h1 { font-size: 28pt; margin: 4mm 0 2mm; } main.nueva { padding-top: 6mm; } .nueva h2 { font-size: 15pt; margin-bottom: 2mm; }
.nueva .partidas li { padding: 2.6mm 0; } .nueva .incluye, .nueva .pagos { margin-bottom: 5mm; } .nueva .total { margin: 2mm 0 5mm auto; } .nueva .mes { padding: 4mm 6mm; gap: 2mm 8mm; } .nueva .pagos div { padding: 3mm 5mm; } .nueva .mes ul { columns: 2; column-gap: 8mm; } .nueva .mes li { break-inside: avoid; } .nueva .firma { margin-top: 5mm; } .nueva .firma div { margin-top: 9mm; }
.pagos { display: grid; grid-template-columns: 1fr 1fr; gap: 6mm; margin-bottom: 9mm; break-inside: avoid; } .pagos div { padding: 5mm 6mm; border: 1px solid #dde1e6; border-radius: 3mm; } .pagos b { display: block; font: 700 15pt/1.2 "Bricolage Grotesque", sans-serif; }
.total { display: grid; grid-template-columns: 1fr auto; gap: 1.5mm 10mm; margin: 4mm 0 10mm auto; width: 82mm; padding-top: 4mm; border-top: .8mm solid ${color}; break-inside: avoid; text-align: right; font-variant-numeric: tabular-nums; }
.total span:nth-child(odd) { text-align: left; } .total b { font-size: 22pt; color: ${color}; } .total strong { text-align: left; align-self: end; font-size: 12pt; }
.mes { display: grid; grid-template-columns: 1fr auto; gap: 4mm 10mm; padding: 7mm 8mm; border-radius: 3mm; background: #f1f3f5; break-inside: avoid; } .mes h2 { margin: 0; } .mes > b { font: 700 17pt/1.1 "Bricolage Grotesque", sans-serif; }
.mes ul { grid-column: 1 / -1; } .mes li { position: relative; padding: .8mm 0 .8mm 6mm; } .mes li::before { content: ""; position: absolute; left: 0; top: 3mm; width: 2.4mm; height: 2.4mm; border-radius: 50%; background: ${color}; }
.firma { display: grid; grid-template-columns: 1fr 70mm; gap: 12mm; align-items: end; margin-top: 7mm; break-inside: avoid; } .firma p { margin: 0; color: #444a54; } .firma div { border-top: 1px solid #1b1d21; padding-top: 2mm; margin-top: 12mm; }
</style></head><body>`;

/** Lo que se cobra cada mes, si lo hay. En una web nueva el panel ya va en el precio (`conPanel`): repetirlo aquí parecía que se perdía sin cuota. */
export const cadaMes = (cuota: number, conPanel = false) => (cuota ? `<section class="mes"><h2>Cada mes, si quieres</h2><b>${euros(Math.round(cuota * 100))}</b><ul>${CADA_MES.slice(conPanel ? 1 : 0).map((x) => `<li>${x}</li>`).join("")}</ul></section>` : "");
export const colorBueno = (c: string) => (/^#[0-9a-f]{6}$/i.test(c) ? c : "#00463c");

export function htmlDelPresupuesto(d: Presupuesto): string {
  const color = colorBueno(d.color);
  const c = cuentas(d.partidas, d.precio, d.iva);
  const hasta = new Date(Date.parse(d.fecha) + d.dias * 86_400_000);
  return `${cabecera(color, `Presupuesto para ${esc(d.host)}`)}
<section class="portada"><p>${d.marca ? `${esc(d.marca)} · ` : ""}${dia(new Date(d.fecha))}</p><h1>Presupuesto<br><span${d.host.length < 28 ? ' style="white-space:nowrap"' : ""}>${esc(d.host)}</span></h1><p>${d.cliente ? `Para ${esc(d.cliente)}. ` : ""}La web saca hoy ${d.nota} sobre 100 en el examen.</p></section>
<main>
<h2>Qué se arregla</h2>
<ul class="partidas">${d.partidas.map((p, i) => `<li><div><h3>${esc(mayuscula(p.que))}</h3>${p.porque ? `<p>${esc(mayuscula(p.porque))}.${p.arreglo ? ` Qué se hace: ${esc(p.arreglo.replace(/, que es gratis$/, ""))}.` : ""}</p>` : ""}</div><b>${euros(c.lineas[i])}</b></li>`).join("")}</ul>
<div class="total">${d.iva ? `<span>Sin IVA</span><span>${euros(c.base)}</span><span>IVA (${d.iva} %)</span><span>${euros(c.iva)}</span>` : ""}<strong>Total</strong><b>${euros(c.total)}</b></div>
${cadaMes(d.cuota)}
<div class="firma"><p>Este precio vale hasta el ${dia(hasta)}.${d.iva ? (d.cuota ? " La cuota va sin IVA." : "") : " No incluye IVA."}</p><div>Conforme</div></div>
</main></body></html>`;
}
