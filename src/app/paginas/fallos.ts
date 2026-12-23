// La pestaña «Fallos posibles»: con qué puede romper la web el cliente (lo que encontró el Cliente Torpe) y el
// arreglo de CSS que lo evita.
import { comparar } from "../../cliente-torpe/comparar.js";
import { arreglosLocalizados, bloqueCss, hojaPrincipal } from "../arreglo-css.js";
import { estadoWeb } from "../estado.js";
import { explicarCausa, juntarFallos, leerReglas } from "../explicar.js";
import { abrirPullRequest, leerArchivo } from "../github.js";
import { DIBUJO_PROBAR } from "../iconos.js";
import { leerWebs, Web } from "../registro.js";
import { nombreEnElPanel } from "../reglas-por-tipo.js";
import { bloque, cuantos, fecha, html, Html, num, punto } from "../vista.js";
import { ficha, noSePudoProponer } from "./ficha.js";
import { panelActual } from "./reglas.js";

const ORDEN_TONO = (f: { grave: boolean; realista: boolean }) => (f.realista ? 0 : 2) + (f.grave ? 0 : 1);

export async function informeWeb(w: Web): Promise<string> {
  const e = await estadoWeb(w, false);
  const r = e.resumen!;
  const panel = await panelActual(w, []);
  const nombre = (campo: string) => nombreEnElPanel(panel.texto, { campo });
  const fallos = juntarFallos(r.causas.map((c) => explicarCausa(c, nombre))).sort((a, b) => ORDEN_TONO(a) - ORDEN_TONO(b) || b.campos.length - a.campos.length);
  const realistas = fallos.filter((f) => f.realista);
  const otros = fallos.filter((f) => !f.realista);
  const reglas = leerReglas(w.resultados!);
  const comp = comparar(w.resultados!);
  const filaFallo = (f: ReturnType<typeof explicarCausa>) => html`
    <li class="fallo">
      ${punto(f.grave ? "mal" : "aviso")}
      <div class="fallo-frase">${f.que}</div>
      <div class="fallo-pasa">${f.pasa}.</div>
      <div class="fallo-solucion"><strong>Solución:</strong> ${f.solucion}.</div>
      <details class="fallo-campos"><summary>En ${cuantos(f.campos.length, "campo", "campos")}</summary>${f.campos.some((c) => c !== "?") ? html`<ul>${[...new Set(f.campos.filter((c) => c !== "?").map(nombre))].map((n) => html`<li>${n}</li>`)}</ul>` : ""}<div class="tecnico">${f.tecnico}${f.detalle ? html`<br>${f.detalle}` : ""}</div></details>
    </li>`;
  return ficha(
    e,
    "informe",
    html`
      ${bloque(
        r.rompenRealistas ? "marca" : "bien",
        DIBUJO_PROBAR,
        r.rompenRealistas ? `El cliente puede romperla de ${cuantos(r.rompenRealistas, "forma", "formas")}` : "El cliente no puede romperla desde el panel",
        `Se probaron ${num(r.probados)} cambios en una copia de la web.`,
        [[r.rompenRealistas, "hoy"], ...(e.conReglas ? [[e.conReglas.rompenRealistas, "con las reglas propuestas"] as [number, string]] : [])],
      )}
      <h2>Con qué la puede romper</h2>
      <p class="nota">${punto("mal")} Grave: la web no se publica o queda rota. &nbsp; ${punto("aviso")} Leve: se ve mal, pero se publica.</p>
      ${realistas.length ? html`<ul class="fallos">${realistas.map(filaFallo)}</ul>` : html`<p class="vacio">Ningún cambio que el panel deja guardar rompe la web.</p>`}
      ${otros.length ? html`<details class="plegado" style="margin-top:8px"><summary>${cuantos(otros.length, "fallo más", "fallos más")} que el panel ya impide</summary><ul class="fallos">${otros.map(filaFallo)}</ul></details>` : ""}
      ${e.reglas ? html`<p class="siguiente"><a class="boton boton-principal" href="/web/${w.id}/reglas">Ver las reglas que lo evitan</a></p>` : ""}
      ${
        reglas?.notas.length
            ? html`<h2>Lo que el panel no puede impedir</h2>
        <p class="nota">De esto se encarga el Guardián antes de publicar.</p>
        <ul class="fallos">${agruparNotas(reglas.notas).map((n) => html`<li class="fallo">${punto("acento")}<div class="fallo-frase">${n.campos.length > 1 ? html`<strong>${n.campos.length} campos:</strong> ${n.que}.` : html`${nombre(n.campos[0])}: ${n.que}.`}</div><div class="fallo-solucion"><strong>Arreglo:</strong> ${n.arreglo}.</div>${n.campos.length > 1 ? html`<details><summary>Qué campos</summary><div class="tecnico">${n.campos.map(nombre).join(" · ")}</div></details>` : ""}</li>`)}</ul>
        ${arregloCss(w)}`
          : ""
      }
      <details class="plegado"><summary>Datos técnicos</summary><dl class="lista-datos">
        <dt>Prueba</dt><dd>${fecha(r.fecha, false)}, ${num(r.minutos)} min, ${r.campos} campos del panel</dd>
        <dt>Cambios que el panel deja guardar</dt><dd>${r.realistas}</dd>
        <dt>Fallos distintos</dt><dd>${realistas.length}</dd>
        ${comp ? html`<dt>Frente al azar</dt><dd>${comp.torpe.pares} fallos distintos; al azar, ${num(comp.azar.pares)} de media en ${comp.semillas} intentos${comp.soloAzar.length ? `, ${comp.soloAzar.length} de ellos nuevos` : ""}</dd>` : ""}
        <dt>Informe completo</dt><dd><code>${w.resultados}/informe.md</code></dd>
      </dl></details>`,
    `Fallos posibles · ${w.nombre}`,
  );
}

/** Ronda 5, mejora 3: el arreglo de CSS que encontró el Cliente Torpe, listo para proponerlo. */
function arregloCss(w: Web): Html {
  const a = arreglosLocalizados(w.resultados!, leerWebs().flatMap((x) => x.resultados ?? []));
  const n = Object.values(a).flat().length;
  if (!n) return html``;
  return html`<section class="caja arreglo-css">
    <h3>Arreglarlo en la web</h3>
    <p>El Cliente Torpe probó en la copia qué línea de CSS lo evita en cada sitio. Son ${n} ${n === 1 ? "sitio" : "sitios"}: se añaden al final de la hoja de estilos con una pull request.</p>
    <details><summary>Ver el CSS</summary><pre>${bloqueCss(a, new Date().toISOString().slice(0, 10)).trim()}</pre></details>
    ${w.repo && w.tipo !== "ajena" ? html`<form method="post" action="/web/${w.id}/arreglo-css"><button class="boton" type="submit">Proponer el arreglo</button> <span class="nota">Después de aceptarlo, pulsa «Repasar mi último cambio» para comprobar que la web aguanta igual o mejor.</span></form>` : html`<p class="nota">Es una web del experimento: no se proponen cambios en su repositorio.</p>`}
  </section>`;
}

export async function proponerArregloCss(w: Web): Promise<string> {
  const e = await estadoWeb(w, false);
  let cuerpo: Html;
  try {
    const a = arreglosLocalizados(w.resultados!, leerWebs().flatMap((x) => x.resultados ?? []));
    if (!w.repo || !Object.keys(a).length) throw new Error("No hay ningún arreglo de CSS encontrado para esta web.");
    const hoja = hojaPrincipal((await leerArchivo(w.repo, "index.html", "main", true)) ?? "");
    if (!hoja) throw new Error("No se ha encontrado la hoja de estilos de la portada (index.html).");
    const css = await leerArchivo(w.repo, hoja, "main", true);
    if (css === undefined) throw new Error(`No se ha podido leer ${hoja} en GitHub.`);
    const url = await abrirPullRequest(w.repo, {
      rama: "guardian-arreglo-css",
      titulo: "CSS: que lo que escriba el cliente no se salga de la pantalla",
      cuerpo: [`Arreglos de una línea que encontró el Cliente Torpe probando en una copia de la web (${Object.values(a).flat().length} sitios). Se añaden al final de \`${hoja}\`.`, "", "Antes de aceptar, mira la web en el móvil. Después, en la app, «Repasar mi último cambio»."].join("\n"),
      archivos: new Map([[hoja, Buffer.from(css.replace(/\s*$/, "\n") + bloqueCss(a, new Date().toISOString().slice(0, 10)))]]),
    });
    cuerpo = html`<section class="caja"><p>${punto("bien")}<strong>Propuesta lista.</strong> Revísala y acéptala en GitHub; la web cambia cuando la aceptes.</p><p><a class="boton boton-principal" href="${url}">Abrir la pull request</a></p></section>`;
  } catch (err: any) {
    cuerpo = noSePudoProponer(err, "No se ha podido preparar el arreglo", [`/web/${w.id}/informe`, "Volver"]);
  }
  return ficha(e, "informe", cuerpo, `Arreglo de CSS · ${w.nombre}`);
}

/** Los avisos que el panel no puede impedir, juntos si tienen el mismo arreglo (ronda 5, mejora 2). */
export function agruparNotas(notas: { campo: string; que: string; arreglo: string }[]): { que: string; arreglo: string; campos: string[] }[] {
  const grupos = new Map<string, { que: string; arreglo: string; campos: string[]; minimo: number }>();
  for (const n of notas) {
    const letras = Number(n.que.match(/\(a partir de (\d+) letras\)/)?.[1] ?? Infinity);
    const base = n.que.replace(/\s*\(a partir de \d+ letras\)/, "");
    const k = `${base}|${n.arreglo}`;
    const g = grupos.get(k) ?? { que: base, arreglo: n.arreglo, campos: [], minimo: Infinity };
    g.campos.push(n.campo);
    g.minimo = Math.min(g.minimo, letras);
    grupos.set(k, g);
  }
  return [...grupos.values()].map(({ que, arreglo, campos, minimo }) => ({ que: Number.isFinite(minimo) ? `${que} (desde ${minimo} letras)` : que, arreglo, campos }));
}
