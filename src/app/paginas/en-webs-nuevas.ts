// Lo primero de Resultados (ronda 19): qué hace el Guardián con los errores en webs que no había visto nunca.
// Detectar no es evitar: la mitad de los errores se publican con un aviso, así que frenar y avisar van por separado.
// Qué medida se enseña lo dice resultados/webs-nuevas/reservadas.json.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { leerFilas } from "../../estudio/webs-nuevas-cuentas.js";
import type { FilaNueva } from "../../estudio/webs-nuevas.js";
import { html, type Html } from "../vista.js";

export interface Reparto {
  total: number;
  frenados: number;
  avisados: number; // se publica, con un aviso
  callados: number;
}
const repartir = (filas: FilaNueva[]): Reparto => {
  const frenados = filas.filter((f) => f.frenado || f.nada).length;
  const callados = filas.filter((f) => !f.frenado && !f.nada && !f.guardian).length;
  return { total: filas.length, frenados, callados, avisados: filas.length - frenados - callados };
};

export function porLoQueHace(todas: FilaNueva[]): { malos: Reparto; normales: Reparto } {
  const filas = todas.filter((f) => !f.panelDeHoy); // el panel ya no deja guardarlo: no puede pasar
  return { malos: repartir(filas.filter((f) => f.malo)), normales: repartir(filas.filter((f) => !f.malo && !f.nada)) };
}

export interface Reservadas {
  webs: string[];
  filas: FilaNueva[];
  /** Las reglas del panel en webs que no se usaron para hacerlas: fallos posibles sin ellas y con ellas. */
  reglas: { webs: number; hoy: number; luego: number };
}
export function leerReservadas(dir = "resultados/webs-nuevas"): Reservadas | undefined {
  const f = join(dir, "reservadas.json");
  if (!existsSync(f)) return undefined;
  const { carpeta, webs, reglas } = JSON.parse(readFileSync(f, "utf-8"));
  return { webs, reglas, filas: leerFilas(join(dir, carpeta), webs) };
}

export function bloqueWebsNuevas(r: Reservadas | undefined): Html {
  if (!r?.filas.length) return html``;
  const { malos, normales } = porLoQueHace(r.filas);
  // la barra va a escala exacta (un cambio de 133 casi no se ve, y así tiene que ser); los números, debajo
  const barra = (r: Reparto, frena: string, avisa: string, calla: string) => {
    const partes = ([["frena", r.frenados, frena], ["avisa", r.avisados, avisa], ["calla", r.callados, calla]] as const).filter(([, n]) => n);
    return html`<div class="reparto" aria-hidden="true">${partes.map(([clase, n]) => html`<i class="${clase}" style="width:${(n / r.total) * 100}%"></i>`)}</div>
    <ul class="reparto-cifras">${partes.map(([clase, n, que]) => html`<li><i class="${clase}" aria-hidden="true"></i><b>${n}</b> ${que}</li>`)}</ul>`;
  };
  return html`<section class="resumen-estado resumen-marca webs-nuevas">
    <p class="resultado-cifra"><b>${malos.total - malos.callados} de ${malos.total}</b> errores detectados en ${r.webs.length} webs que el Guardián no había visto nunca</p>
    <div class="webs-nuevas-barras"><div><h2>Con un error</h2>
    ${barra(malos, "los frena", "se publican y avisa", "se le escapan")}</div>
    <div><h2>Con un cambio que estaba bien</h2>
    ${barra(normales, normales.frenados === 1 ? "lo frena" : "los frena", "se publican, pero avisa sin motivo", "pasan sin decir nada")}</div></div>
    <p class="resultado-nota">Frena lo que deja la web rota y lo que nadie publicaría queriendo, como «lorem ipsum» o una nota sin quitar. Lo demás se publica y lo dice, para no parar al cliente por algo dudoso.</p>
  </section>`;
}
