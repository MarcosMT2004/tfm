// Un cambio del cliente: cómo se enseña (la línea y el detalle) y lo que se puede hacer con él: dar el visto
// bueno, proponer el arreglo o deshacerlo.
import { firmaAviso, separarAceptados } from "../aceptados.js";
import { agruparAvisos } from "../aviso.js";
import { cambiosDelCliente, enClaro, estadoWeb, revisandoOtro } from "../estado.js";
import { abrirPullRequest, arregloDeEjecucion, ErrorGitHub, lanzarFlujo, type Paso } from "../github.js";
import { bloqueAviso, puerta } from "../puerta.js";
import { Web } from "../registro.js";
import { leerMarcas } from "../uso-real.js";
import { crudo, cuando, cuantos, duracion, fallo, fecha, html, Html, mayuscula, punto, ruta, type Tono } from "../vista.js";
import { botonAceptar, estado, ficha, noSePudoProponer } from "./ficha.js";

export const ESTADO_PASO: Record<Paso["estado"], [string, Tono]> = {
  publicado: ["Publicado", "bien"],
  "publicado-con-avisos": ["Publicado con avisos", "aviso"],
  frenado: ["Frenado", "mal"],
  "sin-cambios": ["Sin cambios de contenido", "neutro"],
  sincronizado: ["Puesta al día", "neutro"],
  "en-curso": ["Revisando…", "acento"],
  error: ["Error del Guardián", "aviso"],
  agrupado: ["Revisado con el siguiente", "neutro"],
  esperando: ["Espera tu visto bueno", "acento"],
  "sin-revisar": ["Publicado sin revisar", "mal"],
};

/** Por qué un cambio no tiene detalle, en palabras normales (o nada si lo tiene). */
export function textoSinAviso(p: Paso): string | undefined {
  if (p.estado === "agrupado") return "El cliente guardó otra cosa antes de que el Guardián empezara, así que lo revisó todo junto en el cambio siguiente. Mira ese para ver el resultado.";
  if (p.estado === "sin-revisar") return "El panel guardó este cambio en la web publicada, así que se publicó al momento y el Guardián no lo miró. Abre la web y comprueba que se ve bien. Con el Guardián actualizado, los próximos también se revisan.";
  if (p.resultado || p.estado === "en-curso" || p.estado === "sincronizado") return undefined;
  if (p.sinAviso === "error") return "GitHub no respondió al pedir el detalle de este cambio. Pulsa «Actualizar» para volver a intentarlo.";
  return "GitHub ya no guarda el detalle de este cambio (lo borra a los 90 días) o es de una versión antigua del Guardián. Lo que sí se sabe es el resultado de arriba.";
}

/** «Update datos/fotografia.json (via Pages CMS)» → «Cambio desde el panel en fotografia.json». */
export function tituloLegible(t: string): string {
  const m = t.match(/^(Update|Create|Delete) (.+?) \(via Pages CMS\)$/);
  if (!m) return t;
  const verbo = { Update: "Cambio", Create: "Nuevo", Delete: "Borrado" }[m[1] as "Update"];
  return `${verbo} desde el panel en ${m[2].split("/").pop()}`;
}

/** Qué se tocó, en pocas palabras: el campo con el fallo, el primero que cambió o el título del cambio. */
export function dondeCambio(p: Paso): string {
  const r = p.resultado;
  return r?.avisos.find((a) => a.grave)?.donde ?? r?.cambios[0]?.campo ?? tituloLegible(p.titulo);
}

export function motivo(p: Paso): string {
  const a = p.resultado?.avisos.find((x) => x.grave);
  return a ? `${a.que[0].toUpperCase()}${a.que.slice(1)}.` : "";
}

const etiqueta = (p: Paso) => html`<span class="etiqueta">${estado(ESTADO_PASO[p.estado][1], ESTADO_PASO[p.estado][0])}</span>`;

/** Una línea de «Últimos cambios»: lleva al detalle. */
export function filaCambio(w: Web, p: Paso, nombre?: string): Html {
  return html`<li><a href="/web/${w.id}/historial?cambio=${p.id}">${etiqueta(p)}<span class="fila-que">${ruta(dondeCambio(p))}${nombre ? html` <span class="nota">en ${nombre}</span>` : ""}</span><span class="nota">${cuando(p.fecha)}</span></a></li>`;
}

/** El detalle de un cambio: qué pasó, qué hay que hacer y la puerta. */
export function detalleCambio(w: Web, p: Paso, pasos: Paso[]): Html {
  const hayOtroDespues = cambiosDelCliente(pasos)[0]?.id !== p.id || revisandoOtro(pasos); // el visto bueno solo vale para lo último
  const r = p.resultado;
  const avisos = agruparAvisos(r?.avisos ?? []).sort((a, b) => Number(b.grave) - Number(a.grave));
  // ronda 6, mejora 3: los leves que Marcos ya dio por buenos van aparte, plegados
  const { siguen, aceptados } = separarAceptados(w.id, avisos);
  const volver = `/web/${w.id}/historial?cambio=${p.id}`;
  const sueltos = r ? [...r.nuevas.map((x) => `Nuevo: ${x}`), ...r.borradas.map((x) => `Borrado: ${x}`), ...r.fotosNuevas.map((x) => `Foto subida: ${x.split("/").pop()}`), ...r.fotosBorradas.map((x) => `Foto borrada: ${x.split("/").pop()}`)] : [];
  return html`
    <article class="detalle">
      <header class="detalle-cabeza detalle-${ESTADO_PASO[p.estado][1]}">${etiqueta(p)}
      <h2>${p.estado === "sincronizado" && !p.directo ? "La rama del cliente se puso al día" : ruta(dondeCambio(p))}</h2>
      <p class="nota">${p.directo ? "El cliente guardó en la web publicada. " : p.estado === "sincronizado" ? html`Marcos cambió la web (${tituloLegible(p.titulo)}). ` : ""}${p.autor}, ${fecha(p.fecha)}${p.segundos && p.estado !== "sin-revisar" ? html`. Revisado en ${duracion(p.segundos)}` : ""}</p></header>
      ${p.estado === "en-curso" ? html`<p>El Guardián lo está revisando. Suele tardar unos 4 minutos, porque espera 3 por si el cliente guarda algo más. Pulsa «Actualizar» para ver el resultado.</p>` : ""}
      ${puerta(p)}
      ${r?.vistaPrevia && w.repo ? html`<figure class="vista-previa"><img src="/web/${w.id}/imagen/${p.id}/comparacion.png" alt="Cómo se veía la página en el móvil y cómo queda con el cambio, con lo que cambia recuadrado en rojo" loading="lazy"><figcaption class="nota">Vista previa en el móvil, como la recibe el cliente en el correo.</figcaption></figure>` : ""}
      ${siguen.map((a) => bloqueAviso(a, a.grave ? "" : botonAceptar(w, a, volver)))}
      ${aceptados.length ? html`<details class="aceptados"><summary class="nota">${cuantos(aceptados.length, "aviso leve que diste por bueno", "avisos leves que diste por buenos")}</summary>${aceptados.map((a) => html`<div class="aviso aviso-leve">${punto("aviso")}<div><p class="aviso-donde">${ruta(a.donde)}</p><p class="aviso-que">${mayuscula(a.que)}.</p></div><form method="post" action="/web/${w.id}/volver-a-avisar"><input type="hidden" name="firma" value="${firmaAviso(a)}"><input type="hidden" name="volver" value="${volver}"><button class="boton boton-pequeno" type="submit">Volver a avisar</button></form></div>`)}</details>` : ""}
      ${sueltos.length ? html`<ul>${sueltos.map((x) => html`<li>${x}</li>`)}</ul>` : ""}
      ${p.estado === "esperando" && w.repo ? html`<section class="caja visto-bueno"><p><strong>Toca algo que quieres ver antes de publicar</strong></p><ul>${(r?.delicados ?? []).map((x) => html`<li>${x}</li>`)}</ul>${hayOtroDespues ? html`<p class="nota">El cliente ha guardado algo después. El visto bueno se da en el último cambio, que lo lleva todo junto.</p>` : html`<form method="post" action="/web/${w.id}/aprobar/${p.id}"><button class="boton boton-principal" type="submit">Dar el visto bueno y publicar</button> <span class="nota">El Guardián lo vuelve a revisar y, si sigue bien, lo publica. Si no te convence, usa «Deshacer…».</span></form>`}</section>` : ""}
      ${r?.arreglo?.length && w.repo ? html`<section class="caja arreglo"><p><strong>Arreglo preparado</strong></p><ul>${r.arreglo.map((x) => html`<li>${x}</li>`)}</ul><form method="post" action="/web/${w.id}/arreglar/${p.id}"><button class="boton boton-principal" type="submit">Arreglar</button> <span class="nota">Abre una propuesta en GitHub con el arreglo; la web cambia cuando la aceptes.</span></form></section>` : ""}
      ${p.error ? html`<div class="aviso aviso-leve">${punto("aviso")}<div><p class="aviso-que">${mayuscula(p.error.que)}.</p><p><strong>Qué hacer:</strong> ${mayuscula(p.error.hacer)}.</p></div></div>` : textoSinAviso(p) ? html`<p class="nota">${textoSinAviso(p)}</p>` : ""}
      <div class="acciones">
        ${p.estado === "frenado" && r ? html`<a class="boton boton-principal" href="/web/${w.id}/correo/${p.id}">Ver el correo al cliente</a>` : ""}
        ${p.estado === "publicado-con-avisos" && r ? html`<a class="boton" href="/web/${w.id}/correo/${p.id}">Ver el correo al cliente</a>` : ""}
        ${r?.casos?.length ? html`<form method="post" action="/web/${w.id}/aprender/${p.id}"><button type="submit" class="boton" title="El Cliente Torpe probará este valor en todos los campos del mismo tipo de todas las webs">Aprender este caso</button></form>` : ""}
        ${p.estado === "sin-revisar" && w.url ? html`<a class="boton boton-principal" href="${w.url}">Abrir la web y mirarla</a>` : ""}
        <a class="boton" href="${p.url}">Ver en GitHub</a>
      </div>
      ${botonesVeredicto(w, p)}
    </article>`;
}

/**
 * Arreglo con un clic (segunda tanda, mejora 2): abre una pull request a «contenido» con los archivos que dejó
 * arreglados el Guardián. Antes mira que el cliente no haya vuelto a guardar esos archivos (si no, el arreglo
 * desharía lo nuevo).
 */
export async function proponerArreglo(w: Web, id: number): Promise<string> {
  const e = await estadoWeb(w, false);
  const volver: [string, string] = [`/web/${w.id}/historial?cambio=${id}`, "Volver al cambio"];
  let cuerpo: Html;
  try {
    if (!w.repo) throw new Error("Esta web no tiene repositorio de GitHub.");
    const a = await arregloDeEjecucion(w.repo, id);
    if (!a) throw new Error("Este cambio no tiene ningún arreglo guardado (o ya caducó: GitHub los guarda 90 días).");
    if (a.cambiados.length)
      cuerpo = fallo("El arreglo ya no vale", `El cliente ha vuelto a guardar ${a.cambiados.join(", ")} después de este cambio. Si se aplicara, desharía lo nuevo. Mira el último cambio del historial.`, volver);
    else {
      const url = await abrirPullRequest(w.repo, {
        rama: `guardian-arreglo-${id}`,
        base: "contenido",
        titulo: "Arreglo del Guardián para el último cambio del panel",
        cuerpo: ["El Guardián frenó un cambio (o avisó de una foto) y ha preparado esto:", "", ...a.frases.map((f) => `- ${f}`), "", "Al aceptarla, el Guardián revisa la web otra vez y, si está bien, la publica."].join("\n"),
        archivos: a.archivos,
      });
      cuerpo = html`<section class="caja"><p>${punto("bien")}<strong>Propuesta lista.</strong> Revísala y acéptala en GitHub; el Guardián revisará la web otra vez y la publicará.</p><ul>${a.frases.map((f) => html`<li>${f}</li>`)}</ul><p><a class="boton boton-principal" href="${url}">Abrir la pull request</a></p></section>`;
    }
  } catch (err: any) {
    cuerpo = noSePudoProponer(err, "No se ha podido preparar el arreglo", volver);
  }
  return ficha(e, "historial", cuerpo, `Arreglo · ${w.nombre}`);
}

/**
 * Ronda 6, mejora 5: Marcos da el visto bueno a un cambio delicado. Vuelve a lanzar el Guardián en
 * «contenido» con la huella del cambio que ha visto: si el cliente ha guardado algo más desde entonces,
 * la huella no coincide y el cambio vuelve a esperar (no se publica nada que Marcos no haya visto).
 */
export async function aprobarCambio(w: Web, id: number): Promise<string> {
  const e = await estadoWeb(w);
  const p = e.pasos.find((x) => x.id === id);
  const ultimo = cambiosDelCliente(e.pasos)[0];
  let cuerpo: Html;
  try {
    if (e.errorGitHub && !p) throw new Error(e.errorGitHub);
    if (!w.repo || !p) throw new Error("Ese cambio no está en el historial de esta web.");
    if (p.estado !== "esperando") throw new Error("Ese cambio no está esperando tu visto bueno.");
    if (ultimo?.id !== p.id || !p.sha || revisandoOtro(e.pasos)) throw new Error("El cliente ha guardado algo después: mira el último cambio, que es el que se publicaría.");
    await lanzarFlujo(w.repo, "guardian.yml", "contenido", { aprobado: p.sha });
    cuerpo = html`<section class="caja"><p>${punto("bien")}<strong>Visto bueno dado.</strong> El Guardián lo revisa otra vez y, si sigue bien, lo publica en un par de minutos.</p><p><a class="boton boton-principal" href="/web/${w.id}/historial">Ver el historial</a> <a class="boton" href="https://github.com/${w.repo}/actions/workflows/guardian.yml">Ver en GitHub</a></p></section>`;
  } catch (err: any) {
    const estado = err instanceof ErrorGitHub ? err.estado : 0;
    cuerpo =
      estado === 403 && !err.hasta
        ? fallo("GitHub no deja lanzar el Guardián", "El token necesita permiso de escritura en «Actions» de este repositorio.", ["/token", "Cambiar el token"], err.message)
        : estado === 422
          ? fallo("Esta web no tiene el Guardián nuevo", "Pon al día el Guardián de esta web (pestaña «Guardián») y vuelve a intentarlo.", [`/web/${w.id}/instalar`, "Poner al día"], err.message)
          : fallo("No se ha publicado", enClaro(err, w.repo), [`/web/${w.id}/historial${p ? `?cambio=${p.id}` : ""}`, "Volver al cambio"]);
  }
  return ficha(e, "historial", cuerpo, `Visto bueno · ${w.nombre}`);
}

/** Qué cambiaría en la web al deshacer un cambio: lo que pone hoy y lo que volvería a poner. */
export function queVuelve(p: Paso): Html {
  const cs = p.resultado?.cambios ?? [];
  if (!cs.length) return html``;
  const valor = (v: string) => v.trim() || "(vacío)";
  return html`<dl class="que-vuelve">${cs.slice(0, 5).map((c) => html`<div><dt>${ruta(c.campo)}</dt><dd><span class="antes">${valor(c.despues)}</span><span class="nota">volvería a</span><strong>${valor(c.antes)}</strong></dd></div>`)}</dl>${cs.length > 5 ? html`<p class="nota">Y ${cuantos(cs.length - 5, "campo más", "campos más")}.</p>` : ""}`;
}

/**
 * Deshacer fácil (segunda tanda, mejora 5): el último cambio del cliente, o volver a como estaba ayer, sin
 * entrar en GitHub. Lanza el flujo «Deshacer» de la web, que no borra la historia (añade cambios que revierten)
 * y vuelve a pasar el Guardián. Se pide confirmar en esta página (sin ventanas emergentes).
 */
export async function deshacerWeb(w: Web, hasta?: string): Promise<string> {
  const e = await estadoWeb(w, !hasta); // para confirmar hace falta el historial (cuál es el último cambio)
  const ultimo = cambiosDelCliente(e.pasos)[0];
  let cuerpo: Html;
  if (!hasta)
    cuerpo = html`<section class="caja">
      <h2>¿Qué quieres deshacer?</h2>
      <p>${ultimo ? html`El último cambio del cliente es del ${fecha(ultimo.fecha)}${ultimo.resultado?.cambios.length ? ":" : html`: «${dondeCambio(ultimo)}».`}` : e.errorGitHub ?? "No hay cambios del cliente en el historial reciente."} </p>
      ${ultimo ? queVuelve(ultimo) : ""}
      <form method="post" action="/web/${w.id}/deshacer" class="acciones">
        <button class="boton boton-principal" type="submit" name="hasta" value="ultimo">Deshacer el último cambio</button>
        <button class="boton" type="submit" name="hasta" value="ayer">Volver a como estaba ayer</button>
      </form>
      <p class="nota">«Volver a como estaba ayer» deshace todos los cambios que se han guardado hoy desde el panel. Tus cambios de código no se tocan. No se borra nada: GitHub guarda la historia, y el Guardián revisa la web antes de publicarla.</p>
    </section>`;
  else
    try {
      if (!w.repo) throw new Error("Esta web no tiene repositorio de GitHub.");
      if (hasta !== "ultimo" && hasta !== "ayer") throw new Error("Elige «el último cambio» o «como estaba ayer».");
      await lanzarFlujo(w.repo, "deshacer.yml", "contenido", { hasta });
      cuerpo = html`<section class="caja"><p>${punto("bien")}<strong>En marcha.</strong> ${hasta === "ayer" ? "Se deshacen los cambios de hoy del panel" : "Se deshace el último cambio del cliente"}; en un par de minutos el Guardián revisará la web y la publicará como estaba.</p><p><a class="boton boton-principal" href="/web/${w.id}/historial?ver=todo">Ver el historial</a> <a class="boton" href="https://github.com/${w.repo}/actions/workflows/deshacer.yml">Ver en GitHub</a></p></section>`;
    } catch (err: any) {
      const estado = err instanceof ErrorGitHub ? err.estado : 0;
      cuerpo =
        estado === 403 && !err.hasta
          ? fallo("GitHub no deja lanzar «Deshacer»", "El token necesita permiso de escritura en «Actions» de este repositorio.", ["/token", "Cambiar el token"], err.message)
          : estado === 404 || estado === 422
            ? fallo("Esta web no tiene el «Deshacer» nuevo", "Pon al día el Guardián de esta web (pestaña «Guardián») y vuelve a intentarlo.", [`/web/${w.id}/instalar`, "Poner al día"], err.message)
            : fallo("No se ha podido deshacer", enClaro(err, w.repo), [`/web/${w.id}/historial`, "Volver al historial"]);
    }
  return ficha(e, "historial", cuerpo, `Deshacer · ${w.nombre}`);
}

/** Idea 7 (ronda 4): ¿acertó el Guardián? Lo marca Marcos, para medir las falsas alarmas en uso real. */
function botonesVeredicto(w: Web, p: Paso): Html {
  if (p.estado !== "frenado" && p.estado !== "publicado-con-avisos") return html``;
  const m = leerMarcas().find((x) => x.web === w.id && x.paso === p.id);
  const boton = (si: boolean, texto: string) => html`<button class="boton${m && m.acierto === si ? " boton-principal" : ""}" type="submit" name="acierto" value="${si ? "si" : "no"}"${crudo(m && m.acierto === si ? ' aria-pressed="true"' : ' aria-pressed="false"')}>${texto}</button>`;
  return html`<form class="veredicto" method="post" action="/web/${w.id}/veredicto/${p.id}"><span class="nota veredicto-pregunta">¿Acertó el Guardián?</span>${boton(true, "Sí, era un fallo")}${boton(false, "No era un fallo")}</form>`;
}
