// Lo que comparten las pantallas de una web: la cabecera con sus pestañas, la etiqueta del estado y el aviso de
// cuando una propuesta no sale. Cada pestaña está en su archivo: resumen, fallos, reglas, historial y guardian.
import { estaAceptado } from "../aceptados.js";
import { enClaro, EstadoWeb, sinHistorial } from "../estado.js";
import { ErrorGitHub } from "../github.js";
import { panelDe } from "../puesta-en-marcha.js";
import { Web } from "../registro.js";
import { crudo, fallo, html, Html, inicial, pagina, punto, type Tono } from "../vista.js";

/** Así se apunta un aviso leve de la vigilancia diaria al darlo por bueno (ronda 6, mejora 3). */
export const DONDE_VIGILANCIA = "La web publicada";

/** Ronda 6, mejora 3: «Está bien así» en un aviso leve (deja de salir en esta web hasta que cambie). */
export function botonAceptar(w: Web, a: { donde: string; que: string }, volver: string): Html {
  return html`<form class="aceptar" method="post" action="/web/${w.id}/aceptar"><input type="hidden" name="donde" value="${a.donde}"><input type="hidden" name="que" value="${a.que}"><input type="hidden" name="volver" value="${volver}"><button class="boton boton-pequeno" type="submit" title="No volver a avisar de esto en ${w.nombre} mientras no cambie">Está bien así</button></form>`;
}

/** El estado en una etiqueta («● Guardián activo»), como Vercel o Sentry. */
export function estado(tono: Tono, texto: string): Html {
  return html`<span class="estado estado-${tono}">${punto(tono)}${texto}</span>`;
}

type Pestana = "resumen" | "informe" | "reglas" | "historial" | "instalar";

export function ficha(e: EstadoWeb, actual: Pestana | undefined, cuerpo: Html, titulo?: string): string {
  const w = e.web;
  const pestanas: [Pestana, string, boolean][] = [
    ["resumen", "Resumen", true],
    ["informe", "Fallos posibles", !!e.resumen],
    ["reglas", "Reglas del panel", !!w.copia || !!e.reglas],
    ["historial", "Historial", !!e.repo?.guardianInstalado],
    ["instalar", e.repo?.guardianInstalado || (e.errorGitHub && !e.repo) ? "Guardián" : "Instalar el Guardián", e.instalar],
  ];
  return pagina({
    titulo: titulo ?? w.nombre,
    seccion: "webs",
    webId: w.id,
    cuerpo: html`
      <div class="banda"><div class="migas"><a href="/">Mis webs</a> / ${w.nombre}</div>
      <div class="encabezado">
        <div>
          <h1 class="titulo-web">${inicial(w.nombre)}${w.nombre}</h1>
          <p class="subtitulo estado-web">${estado(e.tono, e.frase)}${w.repo ? html`<a class="repo" href="https://github.com/${w.repo}">${w.repo}</a>` : ""}</p>
          ${e.tono === "mal" || !e.detalle || (actual === "resumen" && (e.sinRevisar || sinHistorial(e))) ? "" : html`<p class="nota">${e.detalle.replace(/\.$/, "")}.</p>`}
        </div>
        <div class="acciones">${w.url ?? e.publicacion?.web ? html`<a class="boton" href="${w.url ?? e.publicacion?.web}">Abrir la web</a>` : ""}${w.repo && e.repo?.guardianInstalado ? html`<a class="boton" href="${panelDe(w.repo)}">Abrir su panel</a>` : ""}${w.copia || w.config ? html`<a class="boton" href="/probar?web=${w.id}">Probar un cambio</a>` : ""}</div>
      </div>
      <nav class="pestanas">${pestanas.filter(([, , si]) => si).map(([p, t]) => html`<a href="/web/${w.id}${p === "resumen" ? "" : "/" + p}"${crudo(p === actual ? ' aria-current="page"' : "")}>${t}</a>`)}</nav></div>
      ${cuerpo}`,
  });
}

/** Lo que se enseña cuando ha salido bien. `lista`: lo que lleva dentro, si hace falta contarlo. */
export const salioBien = (que: string, texto: Html | string, botones: Html, lista: Html | string = "") =>
  html`<section class="caja"><p>${punto("bien")}<strong>${que}</strong> ${texto}</p>${lista}<p>${botones}</p></section>`;

/** ¿Marcos dio por bueno ese aviso de la web publicada? Entonces no se enseña. */
export const dadoPorBueno = (w: Web) => (que: string) => estaAceptado(w.id, { grave: false, donde: DONDE_VIGILANCIA, que });

/** Lo que se enseña si una propuesta no sale. Casi siempre es que al token le falta permiso (GitHub contesta 401, 403 o 404). */
export function noSePudoProponer(err: any, titulo: string, volver: [string, string]): Html {
  return err instanceof ErrorGitHub && [403, 404].includes(err.estado) && !err.hasta
    ? fallo("GitHub no deja proponer el cambio", "La clave necesita permiso de escritura en «Contents», «Pull requests» y «Workflows» de este repositorio.", ["/token", "Cambiar la clave"], err.message)
    : fallo(titulo, enClaro(err), volver, err.message === enClaro(err) ? undefined : err.message);
}
