// Pantalla «Cifras»: los números de todas las webs juntos, tal como irían a la memoria del TFM
// (capítulo de resultados): qué encuentra el Cliente Torpe, cuánto mejora el panel con las reglas
// propuestas y qué hace el Guardián en GitHub Actions de verdad.
import { existsSync } from "node:fs";
import { cambiosDelCliente, estadoWeb } from "../estado.js";
import { casosGuardian, mejoraConReglas } from "../medidas.js";
import { leerWebs } from "../registro.js";
import { MINUTOS_GRATIS, minutosDelMes } from "../minutos.js";
import { chip, cuantos, html, type Html, num, pagina, vacio } from "../vista.js";
import { bloqueComparativa, leerComparativa } from "./comparativa.js";
import { bloqueWebsNuevas, leerReservadas } from "./en-webs-nuevas.js";
import { comparar } from "../../cliente-torpe/comparar.js";
import { leerMarcas, usoReal } from "../uso-real.js";

/** Gris: hoy. Tinta encima: con las reglas. El número va siempre al lado. */
function barraDoble(hoy: number, conReglas: number | undefined, tope: number): Html {
  const ancho = (n: number) => `${Math.min(100, (n / Math.max(1, tope)) * 100)}%`;
  return html`<span class="barra-doble" aria-hidden="true"><i style="width:${ancho(hoy)}"></i>${conReglas ? html`<i class="con-reglas" style="width:${ancho(conReglas)}"></i>` : ""}</span>`;
}

export async function cifras(): Promise<string> {
  const estados = await Promise.all(leerWebs().map((w) => estadoWeb(w)));
  const conInforme = estados.filter((e) => e.resumen);
  const ajenas = estados.filter((e) => e.web.tipo === "ajena");
  const minutos = await minutosDelMes(estados.filter((e) => e.web.tipo !== "ajena" && e.web.repo).map((e) => e.web.repo!)).catch(() => undefined);
  const suma = (f: (e: (typeof conInforme)[number]) => number) => conInforme.reduce((s, e) => s + f(e), 0);
  const causasRealistas = (e: (typeof conInforme)[number]) => e.resumen!.causas.filter((c) => c.realista).length;
  const conGuardian = estados.filter((e) => e.repo?.guardianInstalado);
  const pasos = conGuardian.flatMap((e) => cambiosDelCliente(e.pasos).map((p) => ({ e, p })));
  const publicados = pasos.filter(({ p }) => p.estado.startsWith("publicado")).length;
  const conAviso = pasos.filter(({ p }) => p.estado === "publicado-con-avisos").length;
  const frenados = pasos.filter(({ p }) => p.estado === "frenado").length;
  const tiempos = pasos.map(({ p }) => p.segundos ?? 0).filter(Boolean).sort((a, b) => a - b);
  const mediana = tiempos.length ? tiempos[Math.floor(tiempos.length / 2)] : 0;
  const { filas, aciertos } = casosGuardian();

  const comparaciones = comparacionesDe(conInforme);
  const { medidas, hoy, luego, evita } = mejoraConReglas(estados);
  const tope = Math.ceil(Math.max(1, ...medidas.map((e) => e.resumen!.rompenRealistas)) / 10) * 10;
  const corto = (n: string) => n.replace(/^Mairie d'/, "").replace(/ \(.*\)$/, "");
  const topeAzar = Math.max(1, ...comparaciones.map((c) => c.torpe.pares));
  const medida = leerReservadas();
  const nuevas = bloqueWebsNuevas(medida);
  const otras = medida?.reglas;
  return pagina({
    titulo: "Resultados",
    seccion: "cifras",
    cuerpo: html`
      <div class="banda"><div class="encabezado"><div>
        <h1>Resultados</h1>
        <p class="subtitulo">Lo que hace el Guardián con los errores de un cliente, medido.</p>
      </div></div></div>
      ${nuevas}
      <div class="resultados-dos">
      ${
        medidas.length
          ? html`<section class="bloque"><h2>Lo que evitan las reglas del panel</h2>
        <p>Con las reglas que propone la app, los fallos que un cliente puede provocar bajan de ${hoy} a <strong>${luego}</strong>: un ${evita} % menos.${otras ? html` Ojo: son las mismas ${medidas.length} webs de las que salieron las reglas. En otras ${otras.webs} que no se usaron, bajan de ${otras.hoy} a <strong>${otras.luego}</strong>: un ${Math.round((1 - otras.luego / otras.hoy) * 100)} % menos.` : ""}</p>
        <p class="leyenda"><span><i></i>Hoy</span><span><i class="con-reglas"></i>Con reglas</span></p>
        <ul class="grafico">${medidas.map((e) => html`<li title="${e.web.nombre}: ${e.resumen!.rompenRealistas} fallos hoy, ${e.conReglas!.rompenRealistas} con las reglas"><span>${corto(e.web.nombre)}</span>${barraDoble(e.resumen!.rompenRealistas, e.conReglas!.rompenRealistas, tope)}<span class="grafico-cifras"><span class="solo-lector">de </span>${e.resumen!.rompenRealistas} <span aria-hidden="true">→</span><span class="solo-lector"> a </span> <b>${e.conReglas!.rompenRealistas}</b></span></li>`)}</ul>
        <p class="nota">${num(medidas.reduce((n, e) => n + e.resumen!.probados, 0))} cambios probados y ${medidas.reduce((n, e) => n + e.reglas, 0)} reglas en estas ${medidas.length} webs.</p></section>`
          : nuevas.toString() ? "" : vacio("Todavía no hay resultados", "Cuando una web pase la revisión completa, aquí verás cuántos fallos evitan sus reglas.", ["/anadir", "Añadir web"], "sin-resultados")
      }

      ${bloqueComparativa(leerComparativa())}
      ${
        comparaciones.length
          ? html`<section class="bloque"><h2>Encuentra más fallos que probando al azar</h2>
      <p class="nota">El Cliente Torpe es la herramienta que hace las pruebas: elige cada cambio según el tipo de campo. Con el mismo número de pruebas al azar se encuentran menos fallos distintos. Contra un azar más listo, que también sabe el tipo de cada campo, en otras 7 webs: 74 fallos distintos frente a 41, y 39 graves frente a 4 (en 3 de esas webs empatan).</p>
      <div class="barras">${comparaciones.map(
        (c) => html`<div class="barra-grupo">
          <h3>${c.web}: fallos distintos en ${c.pruebas} pruebas</h3>
          <div class="barra"><span>Cliente Torpe</span><div class="barra-pista"><div class="barra-relleno" style="width:${(c.torpe.pares / topeAzar) * 100}%"></div></div><span class="barra-valor">${c.torpe.pares}</span></div>
          <div class="barra barra-azar"><span>Al azar</span><div class="barra-pista"><div class="barra-relleno" style="width:${(c.azar.pares / topeAzar) * 100}%"></div></div><span class="barra-valor">${num(c.azar.pares)}</span></div>
        </div>`,
      )}</div>
      <details><summary>Tabla completa de la comparación</summary>
      <div class="envoltura-tabla"><table class="tabla">
        <thead><tr><th>Web</th><th class="num">Pruebas</th><th class="num">Rompen algo<br>Torpe · azar</th><th class="num">Fallos distintos<br>Torpe · azar</th><th class="num">Graves<br>Torpe · azar</th><th class="num solo-pc">Causas distintas<br>Torpe · azar</th><th class="num solo-pc">Solo el azar</th></tr></thead>
        <tbody>${comparaciones.map((c) => html`<tr><td>${c.web}</td><td class="num">${num(c.pruebas)}</td><td class="num">${c.torpe.rompenRealistas} · ${num(c.azar.rompenRealistas)}</td><td class="num"><strong>${c.torpe.pares}</strong> · ${num(c.azar.pares)}</td><td class="num">${c.torpe.graves} · ${num(c.azar.graves)}</td><td class="num solo-pc">${c.torpe.causas} · ${num(c.azar.causas)}</td><td class="num solo-pc">${c.soloAzar.length}</td></tr>`)}</tbody>
      </table></div>
      ${comparaciones.some((c) => !c.exacto) ? html`<p class="nota">Algún resultado es anterior al 11-12-2026 y no separa los campos realistas: esos números no son exactos hasta repetir las pruebas.</p>` : ""}</details></section>`
          : ""
      }

      <section class="bloque"><h2>El Guardián en marcha</h2>
      ${pasos.length ? "" : html`<p class="nota">${conGuardian.length ? "Aún no ha revisado ningún cambio de tus clientes." : "Cuando esté puesto en una web, aquí saldrá lo que hace con los cambios de verdad."}</p>`}
      <div class="cifras">
        ${pasos.length ? html`<div class="cifra"><b>${pasos.length}</b><span>${pasos.length === 1 ? "cambio revisado" : "cambios revisados"}, en ${cuantos(conGuardian.length, "web", "webs")}</span></div>
        <div class="cifra"><b>${frenados}</b><span>${frenados === 1 ? "frenado" : "frenados"}. Publicados: ${conAviso} con aviso y ${publicados - conAviso} sin nada que decir</span></div>
        <div class="cifra"><b>${mediana ? `${num(mediana / 60)} min` : "—"}</b><span>por cambio, normalmente (mediana)</span></div>` : ""}
        ${filas.length ? html`<div class="cifra"><b>${aciertos} de ${filas.length}</b><span>casos de prueba acertados</span></div>` : ""}
      </div>
      ${conGuardian.length || !estados.some((e) => e.web.tipo !== "ajena") ? "" : html`<p class="nota">Sin conexión con GitHub no se pueden contar. <a href="/token">Conectar</a>.</p>`}
      ${(() => {
        const u = usoReal(pasos.map(({ e, p }) => ({ web: e.web.id, paso: p })), leerMarcas());
        if (!u.frenados && !u.conAvisos) return "";
        return html`<h3>¿Acierta en uso real?</h3>
        <p>${u.frenados} ${u.frenados === 1 ? "cambio frenado" : "cambios frenados"} y ${u.conAvisos} con avisos. ${u.precision === undefined ? html`Todavía no has marcado ninguno: en cada uno, en el historial, pulsa «Sí, era un fallo» o «No era un fallo».` : html`${u.marcados === 1 ? "En el único que has marcado" : `De los ${u.marcados} que has marcado`}, el Guardián acertó en el <strong>${u.precision} %</strong> (${u.falsasAlarmas} ${u.falsasAlarmas === 1 ? "falsa alarma" : "falsas alarmas"}).${u.sinMarcar ? ` Faltan ${u.sinMarcar} por marcar.` : ""}`}</p>
        ${u.porTipo.length ? html`<details><summary>Lo que más avisa</summary><ul>${u.porTipo.slice(0, 8).map(([t, n]) => html`<li>${t} (${n})</li>`)}</ul></details>` : ""}`;
      })()}

      ${
        filas.length
          ? html`<details><summary>Ver los ${filas.length} casos de prueba</summary>
      <div class="envoltura-tabla"><table class="tabla">
        <thead><tr><th>Qué hace el cliente</th><th>Debería</th><th>Dice</th><th>¿Bien?</th><th class="num">Tiempo</th></tr></thead>
        <tbody>${filas.map((f) => html`<tr><td>${f[1]}</td><td>${f[2]}</td><td>${f[3]}</td><td>${f[4] === "✅" ? chip("Sí", "bien") : chip("No", "mal")}</td><td class="num">${f[5]}</td></tr>`)}</tbody>
      </table></div></details>`
          : ""
      }</section>
      </div>

      <div class="resultados-tres">
      ${existsSync("src/usuarios/prueba.ts") ? html`<section class="bloque"><h2>Prueba con usuarios</h2><p>¿Se entiende la app sin ayuda? Tareas, cronómetro y cuestionario, con la nota hecha.</p><p class="acciones-herramienta"><a class="boton" href="/cifras/usuarios">Abrir la prueba</a></p></section>` : ""}
      ${ajenas.length ? html`<section class="bloque"><h2 id="experimento">Webs del experimento</h2>
      <p class="nota">Webs de otras personas (con licencia libre) en las que se probó el Cliente Torpe. No son clientes: el Guardián no las vigila.</p>
      <ul class="lista-simple">${ajenas.map((e) => html`<li><a href="/web/${e.web.id}">${e.web.nombre}</a>${e.web.repo ? html` <span class="nota">${e.web.repo}</span>` : ""}</li>`)}</ul></section>` : ""}

      ${minutos ? html`<section class="bloque"><h2 id="minutos">Minutos de GitHub este mes</h2>
      <p class="nota">Lo que gastan el Guardián, las publicaciones y las comprobaciones (${MINUTOS_GRATIS.toLocaleString("es-ES")} gratis al mes en repositorios privados). Es una cuenta aproximada.</p>
      <div class="barra"><span>Gastado</span><div class="barra-pista barra-con-tope"><div class="barra-relleno${minutos.total >= MINUTOS_GRATIS * 0.8 ? " barra-aviso" : ""}" style="width:${Math.min(100, (minutos.total / MINUTOS_GRATIS) * 100)}%"></div></div><span class="barra-valor">${minutos.total.toLocaleString("es-ES")} <span class="nota">de ${MINUTOS_GRATIS.toLocaleString("es-ES")}</span></span></div>
      ${minutos.porRepo.some((r) => r.publico) ? html`<p class="nota">No gastan (son públicos): ${minutos.porRepo.filter((r) => r.publico).map((r) => r.repo.split("/")[1]).join(", ")}. Lo que gastaron cuando eran privados sigue contando en GitHub hasta fin de mes.</p>` : ""}
      <ul class="lista-simple">${minutos.porRepo.filter((r) => r.total).map((r) => html`<li><strong>${r.repo.split("/")[1]}</strong>: ${r.total} min <span class="nota">(${Object.entries(r.porFlujo).map(([f, n]) => `${f} ${n}`).join(", ")})</span></li>`)}</ul></section>` : ""}
      </div>

      <details class="plegado"><summary>Tabla completa por web</summary>
      <div class="envoltura-tabla"><table class="tabla">
        <thead><tr><th>Web</th><th class="num solo-pc">Campos</th><th class="num">Probados</th><th class="num solo-pc">Realistas</th><th class="num">Rompen algo</th><th class="num solo-pc">Fallos distintos</th><th class="num">Reglas</th><th class="num">Con reglas</th><th class="num solo-pc">Tiempo</th></tr></thead>
        <tbody>${conInforme.map((e) => {
          const r = e.resumen!;
          const baja = e.conReglas ? Math.round((1 - e.conReglas.rompenRealistas / Math.max(1, r.rompenRealistas)) * 100) : undefined;
          return html`<tr><td><a href="/web/${e.web.id}/informe">${e.web.nombre}</a></td><td class="num solo-pc">${r.campos}</td><td class="num">${num(r.probados)}</td><td class="num solo-pc">${r.realistas}</td><td class="num">${r.rompenRealistas}</td><td class="num solo-pc">${causasRealistas(e)}</td><td class="num">${e.reglas}</td><td class="num">${e.conReglas ? `${e.conReglas.rompenRealistas} (−${baja} %)` : "—"}</td><td class="num solo-pc">${num(r.minutos)} min</td></tr>`;
        })}
        <tr class="fila-total"><td>Total</td><td class="num solo-pc">${suma((e) => e.resumen!.campos)}</td><td class="num">${num(suma((e) => e.resumen!.probados))}</td><td class="num solo-pc">${suma((e) => e.resumen!.realistas)}</td><td class="num"><strong>${suma((e) => e.resumen!.rompenRealistas)}</strong></td><td class="num solo-pc">${suma(causasRealistas)}</td><td class="num">${suma((e) => e.reglas)}</td><td class="num"><strong>${suma((e) => e.conReglas?.rompenRealistas ?? e.resumen!.rompenRealistas)}</strong></td><td class="num solo-pc">${Math.round(suma((e) => e.resumen!.minutos))} min</td></tr>
        </tbody>
      </table></div>
      <p class="nota">«Realistas»: cambios que el panel de hoy deja guardar. «Con reglas»: el Cliente Torpe repetido con las reglas puestas; lo que queda es trabajo del Guardián.</p></details>`,
  });
}

function comparacionesDe(es: { web: { nombre: string; resultados?: string } }[]) {
  return es.flatMap((e) => {
    const c = comparar(e.web.resultados!);
    return c ? [{ ...c, web: e.web.nombre }] : [];
  });
}
