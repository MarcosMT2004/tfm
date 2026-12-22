// Lo de Marcos que se repite en muchas hojas: su marca, su color, cómo le piden ayuda y lo de siempre en los
// presupuestos. Se escribe una vez, en cualquiera de ellas, y sale puesto en las demás (ronda 15). Se guarda en
// datos/firma.json, que no se sube.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { html } from "../vista.js";

const ARCHIVO = () => process.env.FIRMA ?? join("datos", "firma.json");
export const VACIA: Record<string, string> = { marca: "", color: "#00463c", precio: "30", iva: "21", dias: "30", cuota: "", contacto: "" };
export const firma = (): Record<string, string> => ({ ...VACIA, ...(existsSync(ARCHIVO()) ? JSON.parse(readFileSync(ARCHIVO(), "utf-8")) : {}) });

/** Guarda lo que venga; lo que esa pantalla no pregunta se queda como estaba. */
export function guardarFirma(v: Record<string, string>) {
  mkdirSync("datos", { recursive: true });
  const antes = firma();
  const vale = (k: string) => v[k] !== undefined && (k !== "color" || /^#[0-9a-f]{6}$/i.test(v[k]));
  writeFileSync(ARCHIVO(), JSON.stringify(Object.fromEntries(Object.keys(VACIA).map((k) => [k, (vale(k) ? v[k] : antes[k]).slice(0, 160)])), null, 2) + "\n");
}

/** Los dos campos juntos: quién firma y de qué color va la hoja. */
export function campoFirma(rotulo: string, v: Record<string, string> = firma()) {
  return html`<div class="campo-doble con-color"><div class="campo"><label for="marca">${rotulo}</label><input type="text" id="marca" name="marca" value="${v.marca}" placeholder="Tu nombre o tu marca" maxlength="60"></div><div class="campo"><label for="color">Color</label><input type="color" id="color" name="color" value="${v.color}"></div></div>`;
}
