// Pantalla «Mis webs»: lo urgente arriba, una tarjeta por web y los últimos cambios.
import type { Vigilancia } from "../../vigilar/vigilar.js";
import { contarPendientes, pendientes } from "../bandeja.js";
import { avisoGitHub, cambiosDelCliente, cambiosRecientes, estadoWeb, EstadoWeb, frenadosAhora } from "../estado.js";
import { problemasDeLaVigilancia, REPO_VIGILANCIA, token, ultimaVigilancia } from "../github.js";
import { ARCO_GRANDE, ICONO_ORDEN } from "../iconos.js";
import { pedirMiniatura } from "../miniatura.js";
import { tira } from "../puerta.js";
import { leerWebs } from "../registro.js";
import { semaforo, TONO_LUZ } from "../semaforo.js";
import { apuntarPendientes, bloque, crudo, cuando, cuantos, fallo, html, Html, mayuscula, pagina, punto, ruta, vacio } from "../vista.js";
import { filaDePendiente, filaPendiente, filasDeMejoras } from "./bandeja.js";
import { dondeCambio, filaCambio, motivo } from "./cambio.js";
import { pendientesDeClientes } from "./clientes.js";
import { bienvenida } from "./bienvenida.js";
import { botonAceptar, dadoPorBueno, DONDE_VIGILANCIA, estado } from "./ficha.js";

/**
 * Lo que el Guardián se ha encargado de hacer solo en los últimos 30 días (24-12). Solo cuenta cosas que han pasado: ni
 * horas ni dinero «ahorrados», que serían inventados. Un cambio que esperó el visto bueno no se publicó solo.
 */
export function loQueHaHecho(webs: EstadoWeb[], ahora = Date.now()): { solos: number; frenados: number; todos: number } {
  const cambios = webs.flatMap((e) => {
    const suyos = cambiosDelCliente(e.pasos);
    return suyos.filter((p) => ahora - Date.parse(p.fecha) < 30 * 864e5).map((p) => ({ p, conPermiso: suyos[suyos.indexOf(p) + 1]?.estado === "esperando" }));
  });
  return {
    solos: cambios.filter(({ p, conPermiso }) => p.estado.startsWith("publicado") && !conPermiso).length,
    frenados: cambios.filter(({ p }) => p.estado === "frenado").length,
    todos: cambios.length,
  };
}

function bloqueHaHecho(webs: EstadoWeb[]): Html {
  const h = loQueHaHecho(webs);
  if (!h.todos) return html``;
  return html`<section class="ha-hecho" aria-label="Lo que ha hecho el Guardián por ti"><h2>En los últimos 30 días</h2><div class="cifras">
    <div class="cifra"><b>${h.solos}</b><span>${h.solos === 1 ? "cambio de un cliente revisado y publicado" : "cambios de tus clientes revisados y publicados"} sin que hicieras nada</span></div>
    <div class="cifra"><b>${h.frenados}</b><span>${h.frenados === 1 ? "error que no llegó" : "errores que no llegaron"} a verse en la web</span></div>
  </div></section>`;
}

export async function misWebs(): Promise<string> {
  const webs = leerWebs();
  if (!webs.length) {
    apuntarPendientes(...contarPendientes([], pendientesDeClientes())); // sin webs no hay nada que vigilar
    return pagina({ titulo: "Guardián", seccion: "webs", cuerpo: bienvenida(!!token()) });
  }
  const estados = await Promise.all(webs.map((w) => estadoWeb(w)));
  // las webs del experimento (ajenas) van en Resultados: Mis webs es para trabajar. Los clientes, delante
  const ajenas = estados.filter((e) => e.web.tipo === "ajena").length;
  const mias = (["cliente", "prueba"] as const).flatMap((t) => estados.filter((e) => e.web.tipo === t));
  const gh = avisoGitHub(estados.filter((e) => !e.sinPermiso || estados.every((x) => x.web.tipo === "ajena" || x.sinPermiso))); // si solo falta el permiso de alguna, no es un error
  const recientes = cambiosRecientes(estados, 5);
  const vigilancia = await ultimaVigilancia().catch(() => undefined); // si GitHub no responde, sin vigilancia
  const problemas = await problemasDeLaVigilancia().catch(() => []);
  // ronda 6, mejora 1: si la vigilancia o el token fallan, va arriba del todo (el resto está en Pendiente)
  const vigilante = problemas.filter((p) => p.urgencia === 1);
  apuntarPendientes(...contarPendientes(pendientes(estados), [...problemas, ...pendientesDeClientes()]));
  const caidas = mias.flatMap((e) => {
    const s = semaforo(e, vigilancia?.webs ?? []);
    return s.luz === "rojo" && s.publicada ? [{ e, porque: s.publicada }] : [];
  });
  return pagina({
    titulo: "Mis webs",
    seccion: "webs",
    cuerpo: html`
      <div class="banda"><div class="encabezado">
        <h1>Mis webs</h1>
        <div class="acciones"><form method="post" action="/actualizar"><button class="boton" type="submit" title="Volver a leer GitHub">Actualizar</button></form><a class="boton" href="/anadir">Añadir web</a></div>
      </div></div>
      ${gh.tipo === "todas" || gh.tipo === "sin-token" ? "" : resumenDelDia(estados, porMejorar(estados), caidas)}
      ${gh.tipo === "algunas" && !frenadosAhora(estados).length && !caidas.length ? "" : avisoDeGitHub(gh)}
      ${vigilante.length ? html`<ul class="tareas">${vigilante.map((p) => filaPendiente({ tono: "mal", de: "El Guardián", ...p }))}</ul>` : ""}
      ${mias.length ? html`<section class="tarjetas" aria-label="Tus webs">${mias.map((e) => tarjetaWeb(e, vigilancia?.webs ?? [], pedirMiniatura(e.web.id, e.web.url ?? e.publicacion?.web) !== undefined))}</section>
      <p class="nota tras-lista">${vigilancia ? html`Las webs publicadas se vigilan cada mañana; la última vez, ${cuando(vigilancia.fecha)}. <a href="${vigilancia.url}">Ver en GitHub</a>` : REPO_VIGILANCIA ? "La vigilancia diaria de las webs publicadas todavía no ha dejado ningún resultado." : ""}</p>` : ""}
      ${bloqueHaHecho(mias)}
      ${recientes.length ? html`<h2>Últimos cambios</h2><ul class="lista-cambios">${recientes.map(({ e, p }) => filaCambio(e.web, p, e.web.nombre))}</ul>` : ""}
      ${ajenas ? html`<p class="nota tras-lista">Las ${ajenas} webs del experimento están en <a href="/cifras#experimento">Resultados</a>. ¿Primera vez? <a href="/como-funciona">Cómo funciona</a>.</p>` : html`<p class="nota tras-lista"><a href="/como-funciona">Cómo funciona</a></p>`}`,
  });
}

/**
 * Una web en «Mis webs»: su portada, cómo está (la luz del semáforo, segunda tanda, mejora 7), por qué y sus
 * últimos cambios. Si la web publicada falla, eso manda sobre lo que diga el Guardián.
 */
export function tarjetaWeb(e: EstadoWeb, vigilancias: Vigilancia[], conFoto = false): Html {
  const w = e.web;
  const s = semaforo(e, vigilancias, dadoPorBueno(w));
  const frase = !s.publicada ? e.frase : s.luz === "rojo" ? "La web publicada falla" : "Mirar la web publicada";
  const porque = s.publicada ?? (e.sinPermiso ? e.detalle : e.errorGitHub) ?? e.detalle;
  const cambios = cambiosDelCliente(e.pasos);
  return html`<article class="tarjeta">
    <a class="tarjeta-enlace" href="/web/${w.id}">
      <span class="tarjeta-foto${conFoto ? "" : " sin-foto"}" aria-hidden="true">${conFoto ? html`<img src="/web/${w.id}/portada.jpg" alt="" loading="lazy">` : html`${crudo(ARCO_GRANDE)}<b>${[...w.nombre.trim()][0]?.toUpperCase() ?? "?"}</b>`}</span>
      ${estado(!s.publicada && e.tono === "acento" ? "acento" : TONO_LUZ[s.luz], frase)}
      <span class="tarjeta-datos">
        <span class="tarjeta-titulo"><strong class="web-nombre">${w.nombre}</strong>${w.tipo === "prueba" ? html`<small>Pruebas</small>` : ""}</span>
        <span class="tarjeta-porque">${mayuscula(porque)}</span>
        ${e.repo?.guardianInstalado ? html`<span class="tarjeta-pie">${tira(cambios)}<span>${cambios.length ? cuando(cambios[0].fecha) : "Sin cambios todavía"}</span></span>` : ""}
      </span>
    </a>
    ${s.leve ? botonAceptar(w, { donde: DONDE_VIGILANCIA, que: s.leve }, "/") : ""}
  </article>`;
}

/**
 * El aviso de GitHub de «Mis webs». Si fallan todas (o falta el token), un error grande; si solo falla
 * alguna, una línea por web que dice cuál y por qué, y lo demás (el cambio frenado de otra web) se sigue viendo.
 */
function avisoDeGitHub(gh: ReturnType<typeof avisoGitHub>): Html {
  if (gh.tipo === "nada") return html``;
  if (gh.tipo === "sin-token") return fallo("Falta conectar con GitHub", "Sin conexión no se ven los cambios de tus clientes. Se arregla en dos minutos.", ["/token", "Conectar"]);
  const tecnico = gh.webs.map((e) => `${e.web.nombre}: ${e.errorGitHubTecnico ?? e.errorGitHub}`).join("\n");
  if (gh.tipo === "todas") return fallo("No se puede leer GitHub", `${mayuscula(gh.webs[0].errorGitHub!)}. Tus webs siguen protegidas: solo falla esta pantalla.`, ["/token", "Revisar la conexión"], tecnico);
  return html`${gh.webs.map(
    (e) => html`<p class="alerta-suave alerta-linea">${punto("aviso")}<span><strong>No se pudo leer ${e.web.nombre}.</strong> ${mayuscula(e.errorGitHub!)}. Las demás webs se ven bien.</span> <a href="/web/${e.web.id}">Ver</a></p>`,
  )}`;
}

/** Cuántas cosas hay en la bandeja de pendientes que no son un cambio frenado. */
function porMejorar(estados: EstadoWeb[]): number {
  return filasDeMejoras(pendientes(estados).filter((p) => p.urgencia > 1)).length; // como en Pendiente: lo que se repite cuenta una vez
}

/** Con muchas webs, lo urgente no puede empujar las tarjetas al fondo: salen tres y el resto, en Pendiente. */
const URGENTES = 3;

const verTodas = (n: number) => (n > URGENTES ? html`<p class="tras-lista"><a class="boton" href="/pendiente">Ver las ${n} en Pendiente</a></p>` : "");

/**
 * Lo primero que se ve: los cambios frenados o, si no hay, un bloque del color del estado con una frase y tres
 * cifras (webs vigiladas, cambios de esta semana y lo pendiente). Solo dice «Todo en orden» si se han podido
 * mirar todas las webs y las publicadas funcionan.
 */
export function resumenDelDia(estados: EstadoWeb[], pendientesN = 0, caidas: { e: EstadoWeb; porque: string }[] = []): Html {
  const frenados = frenadosAhora(estados);
  const vigiladas = estados.filter((e) => e.repo?.guardianInstalado).length;
  if (frenados.length)
    return html`${frenados.slice(0, URGENTES).map(
      ({ e, p }) => html`<section class="alerta">
        <div>
          <p class="alerta-estado">${punto("mal")}Cambio frenado ${cuando(p.fecha)}</p>
          <h2>${e.web.nombre}: ${ruta(dondeCambio(p))}</h2>
          <p>${motivo(p)} No se ha publicado: la web sigue igual.</p>
        </div>
        <a class="boton" href="/web/${e.web.id}/historial?cambio=${p.id}">Ver el cambio</a>
      </section>`,
    )}${verTodas(frenados.length)}`;
  if (!vigiladas) return html``;
  // 22-12: si hay algo rojo en Pendiente, aquí se dice cuál es (antes ponía «Todo en orden»)
  const ahora = pendientes(estados).filter((p) => p.urgencia === 1 && p.tono !== "acento");
  if (ahora.length && !caidas.length)
    return html`${bloque("mal", ICONO_ORDEN, `${cuantos(ahora.length, "cosa", "cosas")} para ahora`, html`${ahora.length === 1 ? "La tienes aquí debajo" : ahora.length > URGENTES ? "Las últimas, aquí debajo" : "Las tienes aquí debajo"}, con el botón que lo arregla. <span data-avisos></span>`, [[ahora.length, "para ahora", "/pendiente"], ...(pendientesN ? [[pendientesN, "por mejorar", "/pendiente"] as [number, string, string]] : [])])}<ul class="tareas">${ahora.slice(0, URGENTES).map((p) => filaDePendiente(p))}</ul>${verTodas(ahora.length)}`;
  const semana = estados.flatMap((e) => cambiosDelCliente(e.pasos)).filter((p) => Date.now() - Date.parse(p.fecha) < 7 * 864e5).length;
  const sinLeer = estados.filter((e) => e.web.tipo !== "ajena" && e.errorGitHub && !e.sinPermiso);
  const sinConectar = estados.filter((e) => e.web.tipo !== "ajena" && e.sinPermiso);
  const [tono, titulo, texto]: ["bien" | "aviso" | "mal", Html | string, Html | string] = caidas.length
    ? ["mal", html`La web publicada de <a href="/web/${caidas[0].e.web.id}">${caidas[0].e.web.nombre}</a> falla`, `${mayuscula(caidas[0].porque)}.`]
    : sinLeer.length
      ? ["aviso", html`No se puede ver <a href="/web/${sinLeer[0].web.id}">${sinLeer[0].web.nombre}</a>`, `${mayuscula(sinLeer[0].errorGitHub!)}. ${sinLeer.length > 1 ? `Y ${sinLeer.length - 1} más.` : "Las demás están en orden."}`]
      : sinConectar.length
        ? ["bien", `Todo en orden en ${cuantos(vigiladas, "web", "webs")}`, html`Ningún cambio frenado sin arreglar. ${sinConectar.map((e) => e.web.nombre).join(" y ")} no se ve desde aquí: falta <a href="/token">conectar${sinConectar.length === 1 ? "la" : "las"}</a>.`]
        : ["bien", "Todo en orden", "Ningún cambio frenado sin arreglar."];
  return bloque(tono, ICONO_ORDEN, titulo, html`${texto} <span data-avisos></span>`, [
    [vigiladas, vigiladas === 1 ? "web vigilada" : "webs vigiladas"],
    [semana, semana === 1 ? "cambio esta semana" : "cambios esta semana"],
    ...(pendientesN ? [[pendientesN, "por mejorar", "/pendiente"] as [number, string, string]] : []),
  ]);
}
