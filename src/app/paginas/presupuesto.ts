// Herramienta «Presupuesto» (ronda 11, función 2): la pantalla. Sale de una web ya examinada: se marca lo que se
// arregla, se ajustan las horas y se ve la hoja al momento. No se guarda nada del cliente; solo la firma, el
// color y los precios de Marcos (datos/firma.json, que no se sube), para no escribirlos cada vez.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ExamenGuardado } from "../../examen/comparar.js";
import { horasDeEntrada, htmlDelPresupuesto, leerNumero, type Presupuesto } from "../../presupuesto/presupuesto.js";
import { pdfDelInforme } from "../informe-pdf.js";
import { crudo, html, mayuscula, num, vacio } from "../vista.js";
import { leerExamen, pantalla } from "./herramientas.js";

const FIRMA = join("datos", "firma.json");
const DE_ENTRADA: Record<string, string> = { marca: "", color: "#00463c", precio: "30", iva: "21", dias: "30", cuota: "" };
/** La firma, el color y los precios de siempre: los comparten los dos presupuestos. */
export const firma = (): Record<string, string> => ({ ...DE_ENTRADA, ...(existsSync(FIRMA) ? JSON.parse(readFileSync(FIRMA, "utf-8")) : {}) });
/** Guarda lo que venga; lo que esa pantalla no pregunta se queda como estaba. */
export function guardarFirma(v: Record<string, string>) {
  mkdirSync("datos", { recursive: true });
  const antes = firma();
  writeFileSync(FIRMA, JSON.stringify(Object.fromEntries(Object.keys(DE_ENTRADA).map((k) => [k, v[k] ?? antes[k]])), null, 2) + "\n");
}

/** Una hoja en PDF. No se queda ninguna copia: lleva el nombre de un cliente. */
export async function pdfDeHoja(hoja: string): Promise<Buffer> {
  const carpeta = join("datos", "cache", "presupuestos");
  mkdirSync(carpeta, { recursive: true });
  const f = join(carpeta, `${Date.now()}.pdf`);
  await pdfDelInforme(hoja, f, { top: "0", bottom: "0", left: "0", right: "0" });
  const datos = readFileSync(f);
  rmSync(f);
  return datos;
}

function presupuestoDe(e: ExamenGuardado, v: Record<string, string>): Presupuesto {
  const extra = v.extra?.trim() ? [{ que: v.extra.trim().slice(0, 160), horas: leerNumero(v.hextra) ?? 0 }] : [];
  return {
    host: new URL(e.url).hostname.replace(/^www\./, ""),
    nota: e.nota,
    cliente: v.cliente?.trim().slice(0, 80),
    marca: v.marca?.trim().slice(0, 60),
    color: v.color ?? DE_ENTRADA.color,
    fecha: new Date().toISOString(),
    dias: Math.min(365, leerNumero(v.dias) ?? 30),
    precio: leerNumero(v.precio) ?? 0,
    iva: Math.min(100, leerNumero(v.iva) ?? 0),
    cuota: leerNumero(v.cuota) ?? 0,
    partidas: [...e.hallazgos.flatMap((h, i) => (v[`p${i}`] ? [{ que: h.que, porque: h.porque, arreglo: h.arreglo, horas: leerNumero(v[`h${i}`]) ?? 0 }] : [])), ...extra],
  };
}

export const vistaPresupuesto = (v: Record<string, string>): string | undefined => {
  const e = leerExamen(v.web ?? "");
  return e && htmlDelPresupuesto(presupuestoDe(e, v));
};

export async function pdfPresupuesto(v: Record<string, string>): Promise<{ datos: Buffer; nombre: string } | undefined> {
  const hoja = vistaPresupuesto(v);
  if (!hoja) return undefined;
  guardarFirma(v);
  return { datos: await pdfDeHoja(hoja), nombre: `presupuesto-${v.web}.pdf` };
}

export function paginaPresupuesto(host: string): string | undefined {
  const e = leerExamen(host);
  if (!e) return undefined;
  if (!e.hallazgos.length) return pantalla("Presupuesto", "", vacio("Nada que arreglar", "El examen de esta web no encontró nada que mejorar.", [`/herramientas/examen/${host}`, "Volver al examen"]));
  // de entrada, lo importante y lo que conviene; los detalles los marca él si quiere
  const v: Record<string, string> = { web: host, ...firma(), ...Object.fromEntries(e.hallazgos.flatMap((h, i) => [[`h${i}`, num(horasDeEntrada(h.peso))], ...(h.peso === "detalle" ? [] : [[`p${i}`, "si"]])])) };
  const campo = (k: string, t: string, ejemplo = "") => html`<div class="campo"><label for="${k}">${t}</label><input type="text" id="${k}" name="${k}" value="${v[k] ?? ""}" maxlength="160" placeholder="${ejemplo}"${crudo(/^(precio|iva|dias|cuota)$/.test(k) ? ' inputmode="decimal"' : "")}></div>`;
  return pantalla(
    "Presupuesto",
    `Con lo que encontró el examen de ${host}. Marca lo que vas a arreglar y ajusta las horas.`,
    html`<div class="dos-columnas carta-pantalla">
      <form class="formulario" method="post" action="/herramientas/presupuesto/${host}/presupuesto.pdf" data-vista="/herramientas/presupuesto/${host}/vista" data-descarga>
        <input type="hidden" name="web" value="${host}">
        <ul class="partidas-elegir">${e.hallazgos.map((h, i) => html`<li><label class="casilla"><input type="checkbox" name="p${i}" value="si"${crudo(v[`p${i}`] ? " checked" : "")}><span>${mayuscula(h.que)}</span></label><label class="horas"><input type="text" inputmode="decimal" name="h${i}" value="${v[`h${i}`]}" maxlength="6" aria-label="Horas para: ${h.que}"> h</label></li>`)}
          <li class="otra"><input type="text" name="extra" maxlength="160" placeholder="Otra cosa: textos nuevos, fotos…" aria-label="Otra cosa"><label class="horas"><input type="text" inputmode="decimal" name="hextra" maxlength="6" aria-label="Horas para la otra cosa"> h</label></li></ul>
        <div class="columnas-carta">${campo("precio", "Euros por hora")}${campo("cuota", "Cuota al mes (€)", "sin cuota")}${campo("iva", "IVA (%)")}${campo("dias", "Vale (días)")}</div>
        <div class="campo-doble">${campo("cliente", "Para quién", "Bar Pepe")}<div class="campo"><label for="color">Color</label><input type="color" id="color" name="color" value="${v.color}"></div></div>
        ${campo("marca", "Quién lo firma", "Tu nombre o tu marca")}
        <div><button class="boton boton-principal" type="submit">Descargar el PDF</button></div>
        <p class="nota">Las horas son orientativas: cámbialas por las tuyas.</p>
      </form>
      <div class="hoja-previa"><iframe title="Vista previa" src="/herramientas/presupuesto/${host}/vista?${new URLSearchParams(v).toString()}" sandbox></iframe></div>
    </div>`,
  );
}
