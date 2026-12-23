// Pantalla «Cartel para pedir reseñas» (ronda 14, función 4).
import { avisoDelEnlace, FRASE, htmlDelCartel, type Cartel } from "../../resenas/resenas.js";
import { crudo, html } from "../vista.js";
import { pantalla } from "./comun.js";
import { firma } from "./firma.js";
import { pdfDeHoja } from "./presupuesto.js";

const deLaPantalla = (v: Record<string, string>): Cartel => ({ negocio: (v.cliente ?? "").trim().slice(0, 60), frase: (v.frase ?? "").trim().slice(0, 60), enlace: (v.enlace ?? "").trim(), color: v.color ?? "", tarjetas: v.formato === "tarjetas" });
export const vistaResenas = (v: Record<string, string>): string => htmlDelCartel(deLaPantalla(v));

/** El PDF, o la pantalla otra vez con lo que falla: un cartel con un QR que no lleva a nada no se imprime. */
export async function pdfResenas(v: Record<string, string>): Promise<{ archivo: { datos: Buffer; nombre: string } } | { html: string; estado: number }> {
  const mal = avisoDelEnlace(v.enlace ?? "");
  if (mal?.grave) return { estado: 400, html: paginaResenas(v, mal.texto) };
  return { archivo: { datos: await pdfDeHoja(vistaResenas(v)), nombre: v.formato === "tarjetas" ? "tarjetas-resenas.pdf" : "cartel-resenas.pdf" } };
}

export function paginaResenas(de: Record<string, string> = {}, error = ""): string {
  const v: Record<string, string> = { color: firma().color, formato: "cartel", ...de };
  const radio = (k: string, t: string, x: string) => html`<label class="casilla"><input type="radio" name="formato" value="${k}"${crudo(v.formato === k ? " checked" : "")}><span>${t}<small>${x}</small></span></label>`;
  return pantalla(
    "Cartel para pedir reseñas",
    "Para el mostrador o para dar con la cuenta. El cliente apunta con el móvil y escribe la reseña.",
    html`<div class="dos-columnas carta-pantalla">
      <form class="formulario" method="post" action="/herramientas/resenas/cartel.pdf" data-vista="/herramientas/resenas/vista" data-descarga>
        ${error ? html`<p class="error" role="alert">${error}.</p>` : ""}
        <div class="campo-doble"><div class="campo"><label for="cliente">Negocio</label><input type="text" id="cliente" name="cliente" value="${v.cliente ?? ""}" maxlength="60" placeholder="Bar Pepe" list="clientes" autocomplete="off"></div><div class="campo"><label for="color">Color</label><input type="color" id="color" name="color" value="${v.color}"></div></div>
        <div class="campo"><label for="enlace">Enlace para dejar la reseña</label><input type="text" inputmode="url" id="enlace" name="enlace" value="${v.enlace ?? ""}" maxlength="200" required pattern="https://.+" placeholder="https://g.page/r/…/review"><p class="ayuda">Lo da Google al dueño, en su perfil de empresa: «Pedir reseñas».</p></div>
        <div class="campo"><label for="frase">Frase</label><input type="text" id="frase" name="frase" value="${v.frase ?? ""}" maxlength="60" placeholder="${FRASE}"></div>
        <fieldset class="elegir-hoja"><legend>Tamaño</legend>${radio("cartel", "Un cartel", "Una hoja A4. En A5 también se lee: elígelo al imprimir.")}${radio("tarjetas", "Ocho tarjetas", "En una hoja A4, con las líneas para cortar.")}</fieldset>
        <p class="nota">Prueba el QR con tu móvil antes de imprimir muchos. Y mejor no dar nada a cambio de una reseña: las que se compran acaban fuera.</p>
        <div><button class="boton boton-principal" type="submit">Descargar el PDF</button></div>
      </form>
      <div class="hoja-previa"><iframe title="Vista previa" src="/herramientas/resenas/vista?${new URLSearchParams(v).toString()}" sandbox></iframe></div>
    </div>`,
  );
}
