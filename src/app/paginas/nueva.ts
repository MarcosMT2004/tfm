// Pantalla «Presupuesto de una web nueva» (ronda 13, función 2): se elige el tipo de web y los extras, y la hoja se ve
// al momento. Al descargar el PDF se guardan los precios y la firma de Marcos, y queda apuntado en «Clientes y cobros».
import { htmlDelEncargo } from "../../presupuesto/encargo.js";
import { htmlDeWebNueva, leerTarifas, guardarPrecios, totalDe, type WebNueva } from "../../presupuesto/nueva.js";
import { leerNumero } from "../../presupuesto/presupuesto.js";
import { crudo, html, num } from "../vista.js";
import { pantalla } from "./herramientas.js";
import { apuntarPresupuesto, casillaApuntar, clienteLlamado } from "./clientes.js";
import { campoFirma, firma, guardarFirma } from "./firma.js";
import { pdfDeHoja } from "./presupuesto.js";

function webNuevaDe(v: Record<string, string>): WebNueva {
  const t = leerTarifas();
  const i = Math.min(t.tipos.length - 1, leerNumero(v.tipo) ?? 0);
  return {
    cliente: v.cliente?.trim().slice(0, 80),
    marca: v.marca?.trim().slice(0, 60),
    color: v.color ?? "",
    fecha: new Date().toISOString(),
    dias: Math.min(365, leerNumero(v.dias) ?? 30),
    iva: Math.min(100, leerNumero(v.iva) ?? 0),
    aCuenta: Math.min(100, leerNumero(v.aCuenta) ?? 0),
    rondas: leerNumero(v.rondas) ?? 0,
    semanas: leerNumero(v.semanas) ?? 0,
    cuota: leerNumero(v.cuota) ?? 0,
    tipo: { ...t.tipos[i], precio: leerNumero(v[`t${i}`]) ?? 0 },
    extras: [...t.extras.flatMap((x, n) => (v[`e${n}`] ? [{ nombre: x.nombre, precio: leerNumero(v[`x${n}`]) ?? 0 }] : [])), ...(v.extra?.trim() ? [{ nombre: v.extra.trim().slice(0, 160), precio: leerNumero(v.pextra) ?? 0 }] : [])],
  };
}
export const vistaNueva = (v: Record<string, string>): string => (v.hoja === "encargo" ? htmlDelEncargo : htmlDeWebNueva)(webNuevaDe(v));

/** Lo que se apunta en «Clientes y cobros»: el precio con IVA, el tanto por ciento al empezar y la cuota. */
export function presupuestoParaClientes(v: Record<string, string>) {
  const d = webNuevaDe(v);
  return { centimos: totalDe(d).total, aCuenta: d.aCuenta, cuota: Math.round(d.cuota * 100), pantalla: "nueva", valores: v };
}

export async function pdfNueva(v: Record<string, string>): Promise<{ datos: Buffer; nombre: string }> {
  guardarPrecios(v);
  guardarFirma(v);
  if (v.apuntar) apuntarPresupuesto(v.cliente, presupuestoParaClientes(v));
  return { datos: await pdfDeHoja(vistaNueva(v)), nombre: v.hoja === "encargo" ? "hoja-de-encargo.pdf" : "presupuesto-web-nueva.pdf" };
}

export function paginaNueva(cliente = "", hoja = ""): string {
  const t = leerTarifas();
  const suya = firma();
  const precio = (n: number) => (n ? num(n, 2) : "");
  const v: Record<string, string> = { tipo: "0", cliente, hoja: hoja === "encargo" ? hoja : "presupuesto", ...suya, cuota: precio(t.cuota) || suya.cuota, aCuenta: String(t.aCuenta), rondas: String(t.rondas), semanas: String(t.semanas), ...Object.fromEntries([...t.tipos.map((x, i) => [`t${i}`, precio(x.precio)]), ...t.extras.map((x, i) => [`x${i}`, precio(x.precio)])]) };
  // si a este cliente ya se le hizo uno, sale como se dejó: la hoja de encargo tiene que decir lo mismo
  const antes = clienteLlamado(cliente)?.presupuesto;
  if (antes?.pantalla === "nueva") Object.assign(v, antes.valores, { cliente, hoja: v.hoja });
  const campo = (k: string, texto: string, ejemplo = "", numero = false) => html`<div class="campo"><label for="${k}">${texto}</label><input type="text" id="${k}" name="${k}" value="${v[k] ?? ""}" maxlength="80" placeholder="${ejemplo}"${crudo(k === "cliente" ? ' list="clientes" autocomplete="off"' : "")}${crudo(numero ? ' inputmode="decimal"' : "")}></div>`;
  const euros = (k: string, de: string) => html`<label class="horas"><input type="text" inputmode="decimal" name="${k}" value="${v[k] ?? ""}" maxlength="8" placeholder="0" aria-label="Precio de ${de}, en euros"> €</label>`;
  const sinPrecios = [...t.tipos, ...t.extras].every((x) => !x.precio);
  return pantalla(
    "Presupuesto de una web nueva",
    "Elige qué web es y qué extras lleva. Sale el presupuesto y, cuando diga que sí, la hoja de encargo para firmar.",
    html`<div class="dos-columnas carta-pantalla">
      <form class="formulario" method="post" action="/herramientas/nueva/presupuesto.pdf" data-vista="/herramientas/nueva/vista" data-descarga>
        ${sinPrecios ? html`<p class="nota">Pon tus precios una vez: al descargar el PDF se quedan guardados en este ordenador.</p>` : ""}
        ${campo("cliente", "Para quién", "Bar Pepe")}
        <fieldset class="elegir-precio"><legend>Qué web es</legend><ul class="partidas-elegir">${t.tipos.map((x, i) => html`<li><label class="casilla"><input type="radio" name="tipo" value="${i}"${crudo(v.tipo === String(i) ? " checked" : "")}><span>${x.nombre}<small>${x.incluye.join(". ")}</small></span></label>${euros(`t${i}`, x.nombre)}</li>`)}</ul></fieldset>
        <fieldset class="elegir-precio"><legend>Extras</legend><ul class="partidas-elegir">${t.extras.map((x, i) => html`<li><label class="casilla"><input type="checkbox" name="e${i}" value="si"${crudo(v[`e${i}`] ? " checked" : "")}><span>${x.nombre}</span></label>${euros(`x${i}`, x.nombre)}</li>`)}
          <li class="otra"><input type="text" name="extra" value="${v.extra ?? ""}" maxlength="160" placeholder="Otra cosa: traducción, mudanza…" aria-label="Otro extra">${euros("pextra", "el otro extra")}</li></ul></fieldset>
        <div class="columnas-carta">${campo("cuota", "Cuota al mes (€)", "sin cuota", true)}${campo("aCuenta", "Al empezar (%)", "0", true)}${campo("rondas", "Rondas de cambios", "0", true)}${campo("semanas", "Se entrega en (semanas)", "3", true)}${campo("iva", "IVA (%)", "0", true)}${campo("dias", "Vale (días)", "30", true)}</div>
        ${campoFirma("Quién lo firma")}
        <fieldset class="elegir-hoja"><legend>Qué hoja quieres</legend><label class="casilla"><input type="radio" name="hoja" value="presupuesto"${crudo(v.hoja === "encargo" ? "" : " checked")}><span>Presupuesto<small>Para que se decida.</small></span></label><label class="casilla"><input type="radio" name="hoja" value="encargo"${crudo(v.hoja === "encargo" ? " checked" : "")}><span>Hoja de encargo<small>Cuando dice que sí: plazos, cambios, pagos y de quién es la web. Que la revise antes alguien que sepa de leyes.</small></span></label></fieldset>
        ${casillaApuntar}
        <div><button class="boton boton-principal" type="submit">Descargar el PDF</button></div>
      </form>
      <div class="hoja-previa"><iframe title="Vista previa" src="/herramientas/nueva/vista?${new URLSearchParams(v).toString()}" sandbox></iframe></div>
    </div>`,
  );
}
