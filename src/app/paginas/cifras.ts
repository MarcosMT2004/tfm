// Pantalla «Cifras»: los números de todas las webs juntos, tal como irían a la memoria del TFM
// (capítulo de resultados): qué encuentra el Cliente Torpe, cuánto mejora el panel con las reglas
// propuestas y qué hace el Guardián en GitHub Actions de verdad.
import { existsSync, readFileSync } from "node:fs";
import { cambiosDelCliente, estadoWeb } from "../estado.js";
import { leerWebs } from "../registro.js";
import { chip, html, num, pagina } from "../vista.js";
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

  const comparaciones = comparacionesDe(conInforme);
  const medidas = conInforme.filter((e) => e.conReglas);
  const hoy = medidas.reduce((n, e) => n + e.resumen!.rompenRealistas, 0);
  const luego = medidas.reduce((n, e) => n + e.conReglas!.rompenRealistas, 0);
  const evita = hoy ? Math.round((1 - luego / hoy) * 100) : 0;
  const tope = Math.ceil(Math.max(1, ...medidas.map((e) => e.resumen!.rompenRealistas)) / 10) * 10;
  const x = (n: number) => `${(n / tope) * 100}%`;
  const paso = tope > 50 ? 20 : 10;
  const marcas = Array.from({ length: Math.floor(tope / paso) + 1 }, (_, i) => i * paso);
  const corto = (n: string) => n.replace(/^Mairie d'/, "").replace(/ \(.*\)$/, "");
  const topeAzar = Math.max(1, ...comparacionesDe(conInforme).map((c) => c.torpe.pares));
  return pagina({
    titulo: "Cifras",
    seccion: "cifras",
    cuerpo: html`
      <div class="banda">
        <div class="encabezado"><div>
          <h1>${hoy ? `Las reglas propuestas quitan ${evita} de cada 100 fallos` : "Cifras"}</h1>
          <p class="subtitulo">Cambios que el panel deja guardar hoy y que rompen algo en la web, antes y después de poner las reglas que propone el buscador. Son los números del capítulo de resultados del TFM.</p>
        </div></div>
        ${
          medidas.length
            ? html`<div class="figura-banda">
          <div>
            <div class="pesas" role="img" aria-label="Fallos por web antes y después de las reglas propuestas">
              ${medidas.map(
                (e) => html`<div class="pesa">
                  <span class="pesa-nombre">${corto(e.web.nombre)}</span>
                  <div class="pesa-pista" title="${e.web.nombre}: ${e.resumen!.rompenRealistas} fallos hoy, ${e.conReglas!.rompenRealistas} con las reglas">
                    <span class="pesa-tramo" style="left:${x(e.conReglas!.rompenRealistas)};width:${x(e.resumen!.rompenRealistas - e.conReglas!.rompenRealistas)}"></span>
                    <span class="pesa-luego" style="left:${x(e.conReglas!.rompenRealistas)}"></span>
                    <span class="pesa-hoy" style="left:${x(e.resumen!.rompenRealistas)}"></span>
                  </div>
                  <span class="pesa-cifras"><span class="de">${e.resumen!.rompenRealistas}</span> → <span class="a">${e.conReglas!.rompenRealistas}</span></span>
                </div>`,
              )}
            </div>
            <div class="eje" aria-hidden="true"><span></span><div class="eje-marcas">${marcas.map((m) => html`<span style="left:${x(m)}">${m}</span>`)}</div><span></span></div>
            <div class="leyenda"><span><i style="background:var(--coral)"></i>Con el panel de hoy</span><span><i style="background:var(--verde-claro)"></i>Con las reglas propuestas</span></div>
          </div>
          <div class="cifras cifras-2">
            <div class="cifra cifra-acento"><b>${hoy}</b><span>fallos con el panel de hoy</span></div>
            <div class="cifra"><b>${luego}</b><span>con las reglas propuestas</span></div>
            <div class="cifra"><b>${suma((e) => e.resumen!.probados)}</b><span>cambios raros probados</span></div>
            <div class="cifra"><b>${suma((e) => e.reglas)}</b><span>reglas propuestas</span></div>
          </div>
        </div>`
            : ""
        }
      </div>

      <h2>Cliente Torpe y reglas, por web</h2>
      <div class="envoltura-tabla"><table class="tabla">
        <thead><tr><th>Web</th><th class="num solo-pc">Campos</th><th class="num">Probados</th><th class="num solo-pc">Realistas</th><th class="num">Rompen algo (realistas)</th><th class="num solo-pc">Fallos distintos</th><th class="num">Reglas</th><th class="num">Con el panel nuevo</th><th class="num solo-pc">Tiempo</th></tr></thead>
        <tbody>${conInforme.map((e) => {
          const r = e.resumen!;
          const baja = e.conReglas ? Math.round((1 - e.conReglas.rompenRealistas / Math.max(1, r.rompenRealistas)) * 100) : undefined;
          return html`<tr><td><a href="/web/${e.web.id}/informe">${e.web.nombre}</a></td><td class="num solo-pc">${r.campos}</td><td class="num">${r.probados}</td><td class="num solo-pc">${r.realistas}</td><td class="num">${r.rompenRealistas}</td><td class="num solo-pc">${causasRealistas(e)}</td><td class="num">${e.reglas}</td><td class="num">${e.conReglas ? `${e.conReglas.rompenRealistas} (−${baja} %)` : "—"}</td><td class="num solo-pc">${num(r.minutos)} min</td></tr>`;
        })}
        <tr class="fila-total"><td>Total</td><td class="num solo-pc">${suma((e) => e.resumen!.campos)}</td><td class="num">${suma((e) => e.resumen!.probados)}</td><td class="num solo-pc">${suma((e) => e.resumen!.realistas)}</td><td class="num"><strong>${suma((e) => e.resumen!.rompenRealistas)}</strong></td><td class="num solo-pc">${suma(causasRealistas)}</td><td class="num">${suma((e) => e.reglas)}</td><td class="num"><strong>${suma((e) => e.conReglas?.rompenRealistas ?? e.resumen!.rompenRealistas)}</strong></td><td class="num solo-pc">${Math.round(suma((e) => e.resumen!.minutos))} min</td></tr>
        </tbody>
      </table></div>
      <p class="nota">«Realistas»: cambios que el panel de hoy deja guardar. «Con el panel propuesto»: el Cliente Torpe repetido con las reglas puestas; lo que queda es trabajo del Guardián.</p>

      ${
        comparaciones.length
          ? html`<h2>Cliente Torpe frente a cambios al azar</h2>
      <p class="nota">Mismo número de pruebas, mismo detector. La única diferencia es cómo se eligen los cambios: el Cliente Torpe según el tipo de cada campo; al azar, un campo cualquiera con un valor cualquiera (media de varias semillas). Se cuentan solo cambios que el panel deja guardar.</p>
      <div class="barras">${comparaciones.map(
        (c) => html`<div class="barra-grupo">
          <h3>${c.web}: fallos distintos en ${c.pruebas} pruebas</h3>
          <div class="barra"><span>Cliente Torpe</span><div class="barra-pista"><div class="barra-relleno" style="width:${(c.torpe.pares / topeAzar) * 100}%"></div></div><span class="barra-valor">${c.torpe.pares}</span></div>
          <div class="barra barra-azar"><span>Al azar</span><div class="barra-pista"><div class="barra-relleno" style="width:${(c.azar.pares / topeAzar) * 100}%"></div></div><span class="barra-valor">${num(c.azar.pares)}</span></div>
        </div>`,
      )}</div>
      <h3>Todos los números</h3>
      <div class="envoltura-tabla"><table class="tabla">
        <thead><tr><th>Web</th><th class="num">Pruebas</th><th class="num">Rompen algo<br>Torpe · azar</th><th class="num">Fallos distintos<br>Torpe · azar</th><th class="num">Graves<br>Torpe · azar</th><th class="num solo-pc">Causas distintas<br>Torpe · azar</th><th class="num solo-pc">Solo el azar</th></tr></thead>
        <tbody>${comparaciones.map((c) => html`<tr><td>${c.web}</td><td class="num">${c.pruebas}</td><td class="num">${c.torpe.rompenRealistas} · ${num(c.azar.rompenRealistas)}</td><td class="num"><strong>${c.torpe.pares}</strong> · ${num(c.azar.pares)}</td><td class="num">${c.torpe.graves} · ${num(c.azar.graves)}</td><td class="num solo-pc">${c.torpe.causas} · ${num(c.azar.causas)}</td><td class="num solo-pc">${c.soloAzar.length}</td></tr>`)}</tbody>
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
        <tbody>${filas.map((f) => html`<tr><td>${f[1]}</td><td>${f[2]}</td><td>${f[3]}</td><td>${f[4] === "✅" ? chip("Sí", "bien") : chip("No", "mal")}</td><td class="num">${f[5]}</td></tr>`)}</tbody>
      </table></div>`
          : ""
      }`,
  });
}

function comparacionesDe(es: { web: { nombre: string; resultados?: string } }[]) {
  return es.flatMap((e) => {
    const c = comparar(e.web.resultados!);
    return c ? [{ ...c, web: e.web.nombre }] : [];
  });
}
