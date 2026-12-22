// «Comparado con lo que ya existe», en Resultados: los mismos cambios, revisados de cinco formas
// (src/estudio/comparativa.ts). Dos cuentas por herramienta: cuántos fallos ve y cuántas veces avisa de un
// cambio que estaba bien, porque una que avisa siempre lo ve todo y no sirve.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { CASOS } from "../../estudio/comparativa-casos.js";
import { contarHerramientas, HERRAMIENTAS, type Fila } from "../../estudio/comparativa-cuentas.js";
import { html, type Html } from "../vista.js";

export function leerComparativa(dir = "resultados/comparativa"): Fila[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith(".json")).flatMap((f) => JSON.parse(readFileSync(join(dir, f), "utf-8")));
}

export function bloqueComparativa(filas: Fila[]): Html | "" {
  if (!filas.length) return "";
  const cuentas = contarHerramientas(filas);
  const { malos, normales } = cuentas[0];
  const webs = new Set(filas.map((f) => f.web)).size;
  // La medida limpia: la primera pasada en las webs con las que luego se mejoró el Guardián, y lo que hizo ya
  // mejorado en las webs de reserva, que no se habían mirado.
  const deVerdad = (fs: Fila[]) => contarHerramientas(fs.map((f) => ({ ...f, guardian: f.guardianAntes ?? f.guardian }))).find((h) => h.id === "guardian")!;
  const antes = deVerdad(filas.filter((f) => !f.reserva));
  const reserva = filas.filter((f) => f.reserva);
  const limpia = deVerdad(reserva);
  const cambio = filas.some((f) => f.guardianAntes !== undefined && f.guardianAntes !== f.guardian);
  const barra = (n: number, de: number, clase: string) => html`<span class="cmp-barra ${clase}"><i style="width:${de ? (n / de) * 100 : 0}%"></i></span><b>${n} de ${de}</b>`;
  const casos = CASOS.filter((c) => filas.some((f) => f.caso === c.id));
  return html`<section class="bloque"><h2 id="comparativa">Comparado con lo que ya existe</h2>
    <p class="nota">Los mismos ${malos + normales} cambios en ${webs} ${webs === 1 ? "web" : "webs"}, revisados de cinco formas. La buena es la que ve los fallos y se calla con lo demás.</p>
    <div class="cmp" role="table" aria-label="Comparación de herramientas">
      <div class="cmp-fila cmp-cabeza" role="row"><span role="columnheader">Herramienta</span><span role="columnheader">Fallos que ve</span><span role="columnheader">Avisos sin motivo</span></div>
      ${cuentas.map((h) => html`<div class="cmp-fila${h.id === "guardian" ? " cmp-guardian" : ""}" role="row"><strong role="rowheader">${h.nombre}</strong><span class="cmp-dato" role="cell" data-que="Fallos que ve">${barra(h.ve, h.malos, "")}</span><span class="cmp-dato" role="cell" data-que="Avisos sin motivo">${barra(h.molesta, h.normales, "cmp-molesta")}</span></div>`)}
    </div>
    ${cambio ? html`<p class="nota">El Guardián mejoró con esta prueba: la primera vez vio ${antes.ve} de ${antes.malos} y avisó sin motivo ${antes.molesta} de ${antes.normales}.${reserva.length ? ` Después, en ${new Set(reserva.map((f) => f.web)).size} webs que no se habían mirado, vio ${limpia.ve} de ${limpia.malos} y avisó sin motivo ${limpia.molesta} de ${limpia.normales}.` : ""}</p>` : ""}
    <details><summary>Ver cambio a cambio</summary><div class="envoltura-tabla"><table class="tabla">
      <thead><tr><th>Qué hace el cliente</th>${HERRAMIENTAS.map((h) => html`<th class="num">${h.nombre}</th>`)}</tr></thead>
      ${[true, false].map((malo) => html`<tbody><tr class="fila-total"><td colspan="6">${malo ? "Estropean algo: deberían avisar" : "Están bien: no deberían avisar"}</td></tr>
        ${casos.filter((c) => c.malo === malo).map((c) => { const f = filas.filter((x) => x.caso === c.id); return html`<tr><td>${c.que}</td>${HERRAMIENTAS.map((h) => html`<td class="num">${f.filter((x) => x[h.id]).length} de ${f.length}</td>`)}</tr>`; })}</tbody>`)}
    </table></div><p class="nota">Cuántas webs avisan de cada cambio. Los cambios se decidieron buenos o malos antes de probar.</p></details>
  </section>`;
}
