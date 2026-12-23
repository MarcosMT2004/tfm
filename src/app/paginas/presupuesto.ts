// Herramienta «Presupuesto» (ronda 11, función 2): la pantalla. Sale de una web ya examinada: se marca lo que se
// arregla, se ajustan las horas y se ve la hoja al momento. Al descargarlo queda apuntado en «Clientes y cobros».
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import type { ExamenGuardado } from "../../examen/comparar.js";
import { cuentas, horasDeEntrada, htmlDelPresupuesto, leerNumero, type Presupuesto } from "../../presupuesto/presupuesto.js";
import { pdfDelInforme } from "../informe-pdf.js";
import { crudo, html, mayuscula, num, vacio } from "../vista.js";
import { apuntarPresupuesto, casillaApuntar, clienteLlamado } from "./clientes.js";
import { campoFirma, firma, guardarFirma, VACIA } from "./firma.js";
import { leerExamen } from "./examinar.js";
import { pantalla } from "./comun.js";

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
    color: v.color ?? VACIA.color,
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
  const e = leerExamen(v.web)!, p = presupuestoDe(e, v);
  if (v.apuntar) apuntarPresupuesto(v.cliente, { centimos: cuentas(p.partidas, p.precio, p.iva).total, aCuenta: 0, cuota: Math.round((p.cuota ?? 0) * 100), pantalla: `presupuesto/${v.web}`, valores: { ...v, examen: e.fecha } });
  return { datos: await pdfDeHoja(hoja), nombre: `presupuesto-${v.web}.pdf` };
}

export function paginaPresupuesto(host: string, cliente = ""): string | undefined {
  const e = leerExamen(host);
  if (!e) return undefined;
  if (!e.hallazgos.length) return pantalla("Presupuesto", "", vacio("Nada que arreglar", "El examen de esta web no encontró nada que mejorar.", [`/herramientas/examen/${host}`, "Volver al examen"]));
  // de entrada, lo importante y lo que conviene; los detalles los marca él si quiere
  const v: Record<string, string> = { web: host, ...firma(), ...Object.fromEntries(e.hallazgos.flatMap((h, i) => [[`h${i}`, num(horasDeEntrada(h.peso))], ...(h.peso === "detalle" ? [] : [[`p${i}`, "si"]])])), cliente };
  // el que ya se le hizo, si la web no se ha vuelto a examinar: las casillas van en el orden del examen
  const antes = clienteLlamado(cliente)?.presupuesto;
  if (antes?.pantalla === `presupuesto/${host}` && antes.valores.examen === e.fecha) {
    for (const k of Object.keys(v)) if (/^p\d+$/.test(k)) delete v[k];
    Object.assign(v, antes.valores);
  }
  const campo = (k: string, t: string, ejemplo = "") => html`<div class="campo"><label for="${k}">${t}</label><input type="text" id="${k}" name="${k}" value="${v[k] ?? ""}" maxlength="160" placeholder="${ejemplo}"${crudo(k === "cliente" ? ' list="clientes" autocomplete="off"' : "")}${crudo(/^(precio|iva|dias|cuota)$/.test(k) ? ' inputmode="decimal"' : "")}></div>`;
  return pantalla(
    "Presupuesto",
    `Con lo que encontró el examen de ${host}. Marca lo que vas a arreglar y ajusta las horas.`,
    html`<div class="dos-columnas carta-pantalla">
      <form class="formulario" method="post" action="/herramientas/presupuesto/${host}/presupuesto.pdf" data-vista="/herramientas/presupuesto/${host}/vista" data-descarga>
        <input type="hidden" name="web" value="${host}">
        <ul class="partidas-elegir">${e.hallazgos.map((h, i) => html`<li><label class="casilla"><input type="checkbox" name="p${i}" value="si"${crudo(v[`p${i}`] ? " checked" : "")}><span>${mayuscula(h.que)}</span></label><label class="horas"><input type="text" inputmode="decimal" name="h${i}" value="${v[`h${i}`]}" maxlength="6" aria-label="Horas para: ${h.que}"> h</label></li>`)}
          <li class="otra"><input type="text" name="extra" value="${v.extra ?? ""}" maxlength="160" placeholder="Otra cosa: textos nuevos, fotos…" aria-label="Otra cosa"><label class="horas"><input type="text" inputmode="decimal" name="hextra" value="${v.hextra ?? ""}" maxlength="6" aria-label="Horas para la otra cosa"> h</label></li></ul>
        <div class="columnas-carta">${campo("precio", "Euros por hora")}${campo("cuota", "Cuota al mes (€)", "sin cuota")}${campo("iva", "IVA (%)")}${campo("dias", "Vale (días)")}</div>
        ${campo("cliente", "Para quién", "Bar Pepe")}${casillaApuntar}
        ${campoFirma("Quién lo firma")}
        <div><button class="boton boton-principal" type="submit">Descargar el PDF</button></div>
        <p class="nota">Las horas son orientativas: cámbialas por las tuyas.</p>
      </form>
      <div class="hoja-previa"><iframe title="Vista previa" src="/herramientas/presupuesto/${host}/vista?${new URLSearchParams(v).toString()}" sandbox></iframe></div>
    </div>`,
  );
}
