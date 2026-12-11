// Pantalla «Cifras»: los números de todas las webs juntos, tal como irían a la memoria del TFM
// (capítulo de resultados): qué encuentra el Cliente Torpe, cuánto mejora el panel con las reglas
// propuestas y qué hace el Guardián en GitHub Actions de verdad.
import { existsSync, readFileSync } from "node:fs";
import { cambiosDelCliente, estadoWeb } from "../estado.js";
import { leerWebs } from "../registro.js";
import { html, num, pagina } from "../vista.js";
import { comparar } from "../../cliente-torpe/comparar.js";

export async function cifras(): Promise<string> {
  const estados = await Promise.all(leerWebs().map((w) => estadoWeb(w)));
  const conInforme = estados.filter((e) => e.resumen);
  const suma = (f: (e: (typeof conInforme)[number]) => number) => conInforme.reduce((s, e) => s + f(e), 0);
  const causasRealistas = (e: (typeof conInforme)[number]) => e.resumen!.causas.filter((c) => c.realista).length;
  const conGuardian = estados.filter((e) => e.repo?.guardianInstalado);
  const pasos = conGuardian.flatMap((e) => cambiosDelCliente(e.pasos).map((p) => ({ e, p })));
  const publicados = pasos.filter(({ p }) => p.estado.startsWith("publicado")).length;
  const frenados = pasos.filter(({ p }) => p.estado === "frenado").length;
  const tiempos = pasos.map(({ p }) => p.segundos ?? 0).filter(Boolean).sort((a, b) => a - b);
  const mediana = tiempos.length ? tiempos[Math.floor(tiempos.length / 2)] : 0;
  const casos = existsSync("resultados/guardian/README.md") ? readFileSync("resultados/guardian/README.md", "utf-8").replace(/^# .*\n/, "") : "";
  const tablaCasos = casos.split("\n").filter((l) => l.startsWith("|"));
  const filas = tablaCasos.slice(2).map((l) => l.split("|").slice(1, -1).map((c) => c.trim()));
  const aciertos = filas.filter((f) => f[4] === "✅").length;

  const comparaciones = conInforme.flatMap((e) => {
    const c = comparar(e.web.resultados!);
    return c ? [{ ...c, web: e.web.nombre }] : [];
  });
  return pagina({
    titulo: "Cifras",
    seccion: "cifras",
    cuerpo: html`
      <div class="encabezado"><div>
        <h1>Cifras</h1>
        <p class="subtitulo">Lo que han hecho el Cliente Torpe y el Guardián en todas las webs. Son los números para el capítulo de resultados del TFM.</p>
      </div></div>
      <div class="cifras">
        <div class="cifra"><b>${conInforme.length}</b><span>webs probadas</span></div>
        <div class="cifra"><b>${suma((e) => e.resumen!.probados)}</b><span>cambios raros probados</span></div>
        <div class="cifra cifra-acento"><b>${suma((e) => e.resumen!.rompenRealistas)}</b><span>rompen algo y el panel los deja guardar</span></div>
        <div class="cifra"><b>${suma((e) => e.reglas)}</b><span>reglas propuestas</span></div>
      </div>

      <h2>Cliente Torpe y reglas, por web</h2>
      <div class="envoltura-tabla"><table class="tabla">
        <thead><tr><th>Web</th><th class="num">Campos</th><th class="num">Probados</th><th class="num">Realistas</th><th class="num">Rompen algo (realistas)</th><th class="num">Fallos distintos</th><th class="num">Reglas</th><th class="num">Con el panel nuevo</th><th class="num">Tiempo</th></tr></thead>
        <tbody>${conInforme.map((e) => {
          const r = e.resumen!;
          const baja = e.conReglas ? Math.round((1 - e.conReglas.rompenRealistas / Math.max(1, r.rompenRealistas)) * 100) : undefined;
          return html`<tr><td><a href="/web/${e.web.id}/informe">${e.web.nombre}</a></td><td class="num">${r.campos}</td><td class="num">${r.probados}</td><td class="num">${r.realistas}</td><td class="num">${r.rompenRealistas}</td><td class="num">${causasRealistas(e)}</td><td class="num">${e.reglas}</td><td class="num">${e.conReglas ? `${e.conReglas.rompenRealistas} (−${baja} %)` : "—"}</td><td class="num">${num(r.minutos)} min</td></tr>`;
        })}
        <tr><td><strong>Total</strong></td><td class="num">${suma((e) => e.resumen!.campos)}</td><td class="num">${suma((e) => e.resumen!.probados)}</td><td class="num">${suma((e) => e.resumen!.realistas)}</td><td class="num"><strong>${suma((e) => e.resumen!.rompenRealistas)}</strong></td><td class="num">${suma(causasRealistas)}</td><td class="num">${suma((e) => e.reglas)}</td><td class="num"><strong>${suma((e) => e.conReglas?.rompenRealistas ?? e.resumen!.rompenRealistas)}</strong></td><td class="num">${Math.round(suma((e) => e.resumen!.minutos))} min</td></tr>
        </tbody>
      </table></div>
      <p class="nota">«Realistas»: cambios que el panel de hoy deja guardar. «Con el panel propuesto»: el Cliente Torpe repetido con las reglas puestas; lo que queda es trabajo del Guardián.</p>

      ${
        comparaciones.length
          ? html`<h2>Cliente Torpe frente a cambios al azar</h2>
      <p class="nota">Mismo número de pruebas, mismo detector. La única diferencia es cómo se eligen los cambios: el Cliente Torpe según el tipo de cada campo; al azar, un campo cualquiera con un valor cualquiera (media de varias semillas). Se cuentan solo cambios que el panel deja guardar.</p>
      <div class="envoltura-tabla"><table class="tabla">
        <thead><tr><th>Web</th><th class="num">Pruebas</th><th class="num">Rompen algo<br>Torpe · azar</th><th class="num">Fallos distintos<br>Torpe · azar</th><th class="num">Graves<br>Torpe · azar</th><th class="num">Causas distintas<br>Torpe · azar</th><th class="num">Solo el azar</th></tr></thead>
        <tbody>${comparaciones.map((c) => html`<tr><td>${c.web}</td><td class="num">${c.pruebas}</td><td class="num">${c.torpe.rompenRealistas} · ${num(c.azar.rompenRealistas)}</td><td class="num"><strong>${c.torpe.pares}</strong> · ${num(c.azar.pares)}</td><td class="num">${c.torpe.graves} · ${num(c.azar.graves)}</td><td class="num">${c.torpe.causas} · ${num(c.azar.causas)}</td><td class="num">${c.soloAzar.length}</td></tr>`)}</tbody>
      </table></div>
      ${comparaciones.some((c) => !c.exacto) ? html`<p class="nota">Algún resultado es anterior al 11-12-2026 y no separa los campos realistas: esos números no son exactos hasta repetir las pruebas.</p>` : ""}`
          : ""
      }

      <h2>Guardián en GitHub Actions</h2>
      <div class="cifras">
        <div class="cifra"><b>${conGuardian.length}</b><span>repositorios con el Guardián</span></div>
        <div class="cifra"><b>${pasos.length}</b><span>cambios del cliente revisados</span></div>
        <div class="cifra"><b>${publicados} / ${frenados}</b><span>publicados / frenados</span></div>
        <div class="cifra"><b>${mediana ? `${num(mediana / 60)} min` : "—"}</b><span>tiempo típico por cambio (mediana)</span></div>
      </div>
      ${conGuardian.length ? "" : html`<p class="nota">Sin token de GitHub no se pueden contar.</p>`}

      ${
        filas.length
          ? html`<h2>Casos simulados del Guardián</h2>
      <p class="nota">${aciertos} de ${filas.length} casos dicen lo esperado (<code>npx tsx src/guardian/simular.ts</code>).</p>
      <div class="envoltura-tabla"><table class="tabla">
        <thead><tr><th>Qué hace el cliente</th><th>Debería</th><th>Dice</th><th>¿Bien?</th><th class="num">Tiempo</th></tr></thead>
        <tbody>${filas.map((f) => html`<tr><td>${f[1]}</td><td>${f[2]}</td><td>${f[3]}</td><td>${f[4]}</td><td class="num">${f[5]}</td></tr>`)}</tbody>
      </table></div>`
          : ""
      }`,
  });
}
