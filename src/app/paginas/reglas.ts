// La pestaña «Reglas del panel»: cuáles faltan, cuáles están puestas y proponer las elegidas.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { juntarReglas, reglasRapidas } from "../../cliente-torpe/reglas-rapidas.js";
import { estadoWeb } from "../estado.js";
import { type Regla, reglaLegible } from "../explicar.js";
import { abrirPullRequest, leerArchivo } from "../github.js";
import { ICONO_ORDEN } from "../iconos.js";
import { Web } from "../registro.js";
import { aplicarElegidas, apuntarDecision, panelDeLaCopia, reglaPuesta, reglasMedidas } from "../reglas-elegidas.js";
import { agruparPorTipo, nombreEnElPanel, type TipoDeRegla } from "../reglas-por-tipo.js";
import { bloque, crudo, cuantos, html, Html, punto } from "../vista.js";
import { ficha, noSePudoProponer } from "./ficha.js";

/**
 * Mejora 2 (2026-12-16): todas las reglas de una web, en un orden fijo (las posiciones viajan en el formulario):
 * primero las del Cliente Torpe (medidas rompiendo una copia) y detrás las rápidas (leídas del contenido, en
 * segundos, reglas-rapidas.ts) que no repiten campo y tipo.
 */
export function reglasDeLaWeb(w: Web): Regla[] {
  let rapidas: Regla[] = [];
  try {
    const panel = panelDeLaCopia(w);
    if (panel) rapidas = reglasRapidas(w.copia!, panel);
  } catch {
    /* un panel o unos datos que no se pueden leer: sin reglas rápidas */
  }
  return juntarReglas(reglasMedidas(w), rapidas);
}

/** Cuántas se van a mandar: con «las marcadas» a secas, quien iba con prisa mandaba también las que no veía. (app.js lo pone al día) */
export const textoProponer = (n: number) => (n === 1 ? "Proponer la regla marcada" : n ? `Proponer las ${n} reglas marcadas` : "Marca alguna regla");

const cuantasReglas = (tipos: TipoDeRegla[]) => tipos.reduce((n, t) => n + t.campos.reduce((m, c) => m + c.indices.length, 0), 0);

/** Una fila por lo que evitan; dentro, campo a campo. `marcadas`: si vienen ya elegidas. */
function filasDeReglas(tipos: TipoDeRegla[], marcadas: boolean, sePuede: boolean): Html {
  return html`<ul class="tipos-regla">${tipos.map((t) => html`<li>
      ${sePuede ? html`<input type="checkbox" data-todas aria-label="${t.titulo}: todos los campos"${crudo(marcadas ? " checked" : "")}>` : ""}
      <details><summary><strong>${t.titulo}</strong><span class="cuantos">${cuantos(t.campos.length, "campo", "campos")}</span><small>${t.explica}</small></summary>
      <ul>${t.campos.map((c) => html`<li>${sePuede ? html`<label><input type="checkbox" name="r${c.indices[0]}" value="${c.indices.join(",")}"${crudo(marcadas ? " checked" : "")}><span>${c.nombre}</span></label>` : html`<span>${c.nombre}</span>`}<small>${c.limite}</small></li>`)}</ul></details>
    </li>`)}</ul>`;
}

/** Pantalla «Reglas del panel»: las que faltan (las medidas, ya marcadas), las que ya están y las que se deducen del contenido. */
export async function reglasWeb(w: Web): Promise<string> {
  const e = await estadoWeb(w, false);
  const reglas = reglasDeLaWeb(w);
  const panel = await panelActual(w, reglas);
  const de = (si: (r: Regla, i: number) => boolean) => agruparPorTipo(reglas, reglas.map((_, i) => i).filter((i) => si(reglas[i], i)), panel.texto);
  const medida = (r: Regla) => r.origen !== "datos de la web";
  const medidas = reglas.filter(medida).length;
  const total = medidas || reglas.length;
  const puestas = reglas.filter((r, i) => panel.puestas[i] && (medida(r) || !medidas)).length;
  const faltan = de((r, i) => medida(r) && !panel.puestas[i]);
  const deducidas = de((r, i) => !medida(r) && !panel.puestas[i]);
  const yaEstan = de((_r, i) => panel.puestas[i]);
  const marcadas = cuantasReglas(faltan) || (medidas ? 0 : cuantasReglas(deducidas)); // las que salen ya marcadas
  const puede = !!w.repo && w.tipo !== "ajena";
  const quedan = total - puestas;
  return ficha(
    e,
    "reglas",
    html`
      ${bloque(
        quedan ? "marca" : "bien",
        ICONO_ORDEN,
        quedan ? `${cuantos(quedan, "regla", "reglas")} por poner en su panel` : "El panel ya tiene sus reglas",
        "Con una regla, el panel no deja guardar lo que rompe la web y le dice al cliente por qué.",
        [[puestas, puestas === 1 ? "puesta" : "puestas"], [quedan, "por poner"]],
      )}
      ${faltan.length || deducidas.length ? html`<form method="post" action="/web/${w.id}/reglas" class="reglas-panel">
        ${faltan.length ? html`<h2>Comprobadas en una copia de la web</h2><p class="nota">Cada una evita un fallo que se vio al probarla. Desmarca lo que no quieras; abre una fila para elegir campo a campo.</p>${filasDeReglas(faltan, puede, puede)}` : ""}
        ${deducidas.length
          ? medidas
            ? html`<details class="plegado"><summary>Más reglas, por lo que ya tiene escrito la web</summary><p class="nota">Estas no se han probado: salen de mirar sus textos. Marca solo las que tengan sentido.</p>${filasDeReglas(deducidas, false, puede)}</details>`
            : html`<h2>Por lo que ya tiene escrito la web</h2><p class="nota">No se han probado: salen de mirar sus textos. Desmarca lo que no quieras; abre una fila para elegir campo a campo.</p>${filasDeReglas(deducidas, puede, puede)}`
          : ""}
        ${puede ? html`<p class="barra-envio"><button class="boton boton-principal" type="submit" data-proponer${marcadas ? "" : crudo(" disabled")}>${textoProponer(marcadas)}</button> <span class="nota">Se abre una propuesta en GitHub. El panel no cambia hasta que la aceptas.</span></p>` : html`<p class="nota">${w.repo ? "Es una web del experimento: no se proponen cambios en su repositorio." : "Esta web no tiene su repositorio de GitHub apuntado, así que no se pueden proponer."}</p>`}
      </form>` : ""}
      ${yaEstan.length ? html`<details class="plegado"><summary>Las que ya están en su panel</summary>${filasDeReglas(yaEstan, false, false)}</details>` : ""}
      ${panel.deLaWeb || !puede ? "" : html`<p class="nota">No se ha podido leer el panel en GitHub: se compara con el de la copia de prueba.</p>`}`,
    `Reglas del panel · ${w.nombre}`,
  );
}

/** Idea 5 (ronda 4): el panel que tiene ahora la web (en GitHub; si no, el de la copia) y qué reglas ya lleva. */
export async function panelActual(w: Web, reglas: Regla[], fresco = false): Promise<{ texto?: string; deLaWeb: boolean; puestas: boolean[] }> {
  let texto: string | undefined;
  let deLaWeb = false;
  if (w.repo && w.tipo !== "ajena") {
    texto = await leerArchivo(w.repo, ".pages.yml", "main", fresco).catch(() => undefined);
    deLaWeb = !!texto;
  }
  if (!texto && w.copia && existsSync(join(w.copia, ".pages.yml"))) texto = readFileSync(join(w.copia, ".pages.yml"), "utf-8");
  return { texto, deLaWeb, puestas: reglas.map((r) => (texto ? reglaPuesta(texto, r) : false)) };
}

/** Propone el .pages.yml con las reglas elegidas y apunta la decisión. */
export async function proponerReglas(w: Web, elegidasTexto: string[]): Promise<string> {
  const e = await estadoWeb(w, false);
  const reglas = reglasDeLaWeb(w); // las del Cliente Torpe y, detrás, las rápidas (mismo orden que en las pantallas)
  const panel = await panelActual(w, reglas, true); // al proponer, el panel de ahora mismo
  const yaPuestas = reglas.map((_, i) => i).filter((i) => panel.puestas[i]);
  const elegidas = elegidasTexto.flatMap((t) => t.split(",").map(Number)).filter((i) => Number.isInteger(i) && reglas[i] && !panel.puestas[i]);
  let cuerpo: Html;
  try {
    if (!w.repo || !panel.deLaWeb || !panel.texto) throw new Error("No se ha podido leer el panel (.pages.yml) de la web en GitHub.");
    if (!elegidas.length) throw new Error("No has elegido ninguna regla que falte en el panel.");
    const url = await abrirPullRequest(w.repo, {
      rama: "guardian-reglas",
      titulo: `Panel: ${elegidas.length} ${elegidas.length === 1 ? "regla nueva" : "reglas nuevas"} para que el cliente no rompa la web`,
      cuerpo: ["Reglas elegidas en la app del Guardián. Las «medidas» salen de un fallo que encontró el Cliente Torpe en una copia de la web; las «de tu contenido», de lo que ya tiene escrito la web:", "", ...elegidas.map((i) => `- **${nombreEnElPanel(panel.texto, reglas[i])}**: ${reglaLegible(reglas[i])} (${reglas[i].origen === "datos de la web" ? "de tu contenido" : "medida"}: ${reglas[i].porque})`)].join("\n"),
      archivos: new Map([[".pages.yml", Buffer.from(aplicarElegidas(panel.texto, reglas, elegidas))]]),
    });
    apuntarDecision(w.id, reglas, elegidas, yaPuestas); // cuando ya hay propuesta: un intento fallido no es una decisión
    cuerpo = html`<section class="caja"><p>${punto("bien")}<strong>Propuesta lista con ${elegidas.length} ${elegidas.length === 1 ? "regla" : "reglas"}.</strong> Ábrela y pulsa el botón verde «Merge pull request» y luego «Confirm merge». El panel cambia al aceptarla.</p><p><a class="boton boton-principal" href="${url}">Abrir la propuesta en GitHub</a>${e.instalar && !e.repo?.guardianInstalado ? html` <a class="boton" href="/web/${w.id}/instalar">Ya la he aceptado</a>` : ""}</p></section>`;
  } catch (err: any) {
    cuerpo = noSePudoProponer(err, "No se ha podido preparar la propuesta", [`/web/${w.id}/reglas`, "Volver"]);
  }
  return ficha(e, "reglas", cuerpo, `Reglas · ${w.nombre}`);
}
