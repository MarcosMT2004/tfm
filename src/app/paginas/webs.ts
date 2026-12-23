// Pantalla «Mis webs» y la ficha de cada web (resumen, informe, historial, instalar).
import { cifrasDelMes, diaAqui, informeMensual, nombreDelMes } from "../mensual.js";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { htmlDelCorreo } from "../../guardian/correo.js";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { enClaro, avisoGitHub, cambiosDelCliente, cambiosRecientes, EstadoWeb, estadoWeb, frenadosAhora, guardadosEnElPanel, revisandoOtro, sinHistorial } from "../estado.js";
import { explicarCausa, juntarFallos, leerReglas, reglaLegible, type Regla } from "../explicar.js";
import { abrirPullRequest, archivosDeLaRaiz, arregloDeEjecucion, ErrorGitHub, historial, lanzarFlujo, leerArchivo, releer, type Paso, propuestaAbierta, problemasDeLaVigilancia, ultimaVigilancia } from "../github.js";
import { avisoPublicada, semaforo, TONO_LUZ } from "../semaforo.js";
import { estaAceptado, firmaAviso, separarAceptados } from "../aceptados.js";
import { saludDeLaWeb } from "../salud.js";
import { htmlDelInforme, pdfDelInforme } from "../informe-pdf.js";
import { flujosExtra } from "../actualizaciones.js";
import { conBotones } from "../../guardian/botones.js";
import { archivosParaActualizar, archivosParaInstalar, assetsIgnoreConGuardian, CARPETA_HERRAMIENTA, versionLocal } from "../instalar.js";
import { aplicarElegidas, apuntarDecision, panelDeLaCopia, reglaPuesta, reglasMedidas } from "../reglas-elegidas.js";
import { agruparPorTipo, nombreEnElPanel, type TipoDeRegla } from "../reglas-por-tipo.js";
import { juntarReglas, reglasRapidas } from "../../cliente-torpe/reglas-rapidas.js";
import { arreglosLocalizados, bloqueCss, hojaPrincipal } from "../arreglo-css.js";
import { leerMarcas } from "../uso-real.js";
import { configDe, leerWebs, Web } from "../registro.js";
import { comparar } from "../../cliente-torpe/comparar.js";
import { contarPendientes, pendientes } from "../bandeja.js";
import { pendientesDeClientes } from "./clientes.js";
import { pedirMiniatura } from "../miniatura.js";
import type { Vigilancia } from "../../vigilar/vigilar.js";
import { leerRegresion } from "../repasar.js";
import { fraseComparacion } from "../../cliente-torpe/regresion.js";
import { bloqueAviso, puerta, tira } from "../puerta.js";
import { filaDePendiente, filaPendiente, filasDeMejoras } from "./bandeja.js";
import { DATOS_CORREO, panelDe, pasosPuesta, type PasoPuesta } from "../puesta-en-marcha.js";
import { apuntarPendientes, bloque, chip, crudo, cuando, cuantos, mayuscula, diaDe, duracion, fallo, fecha, html, Html, inicial, markdown, num, pagina, punto, ruta, type Tono, vacio } from "../vista.js";
import { agruparAvisos } from "../aviso.js";
import { ARCO_GRANDE, DIBUJO_PROBAR, ICONO_ORDEN } from "../iconos.js";

export async function misWebs(): Promise<string> {
  const webs = leerWebs();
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
      <p class="nota tras-lista">${vigilancia ? html`Las webs publicadas se vigilan cada mañana; la última vez, ${cuando(vigilancia.fecha)}. <a href="${vigilancia.url}">Ver en GitHub</a>` : "La vigilancia diaria de las webs publicadas todavía no ha dejado ningún resultado."}</p>` : ""}
      ${recientes.length ? html`<h2>Últimos cambios</h2><ul class="lista-cambios">${recientes.map(({ e, p }) => filaCambio(e.web, p, e.web.nombre))}</ul>` : ""}
      ${webs.length ? "" : vacio("Todavía no hay ninguna web", "Añade la primera y el Guardián te dirá qué puede romper el cliente.", ["/anadir", "Añadir web"], "sin-webs")}
      ${ajenas ? html`<p class="nota tras-lista">Las ${ajenas} webs del experimento del TFM están en <a href="/cifras#experimento">Resultados</a>. ¿Primera vez? <a href="/como-funciona">Cómo funciona</a>.</p>` : html`<p class="nota tras-lista"><a href="/como-funciona">Cómo funciona</a></p>`}`,
  });
}

/** Así se apunta un aviso leve de la vigilancia diaria al darlo por bueno (ronda 6, mejora 3). */
const DONDE_VIGILANCIA = "La web publicada";

/** Ronda 6, mejora 3: «Está bien así» en un aviso leve (deja de salir en esta web hasta que cambie). */
function botonAceptar(w: Web, a: { donde: string; que: string }, volver: string): Html {
  return html`<form class="aceptar" method="post" action="/web/${w.id}/aceptar"><input type="hidden" name="donde" value="${a.donde}"><input type="hidden" name="que" value="${a.que}"><input type="hidden" name="volver" value="${volver}"><button class="boton boton-pequeno" type="submit" title="No volver a avisar de esto en ${w.nombre} mientras no cambie">Está bien así</button></form>`;
}

/**
 * Una web en «Mis webs»: su portada, cómo está (la luz del semáforo, segunda tanda, mejora 7), por qué y sus
 * últimos cambios. Si la web publicada falla, eso manda sobre lo que diga el Guardián.
 */
export function tarjetaWeb(e: EstadoWeb, vigilancias: Vigilancia[], conFoto = false): Html {
  const w = e.web;
  const s = semaforo(e, vigilancias, (que) => estaAceptado(w.id, { grave: false, donde: DONDE_VIGILANCIA, que }));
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

/** El estado en una etiqueta («● Guardián activo»), como Vercel o Sentry. */
export function estado(tono: Tono, texto: string): Html {
  return html`<span class="estado estado-${tono}">${punto(tono)}${texto}</span>`;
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

/** Gris: hoy. Tinta encima: con las reglas. El número va siempre al lado. */
export function barraDoble(hoy: number, conReglas: number | undefined, tope: number): Html {
  const ancho = (n: number) => `${Math.min(100, (n / Math.max(1, tope)) * 100)}%`;
  return html`<span class="barra-doble" aria-hidden="true"><i style="width:${ancho(hoy)}"></i>${conReglas ? html`<i class="con-reglas" style="width:${ancho(conReglas)}"></i>` : ""}</span>`;
}

type Pestana = "resumen" | "informe" | "reglas" | "historial" | "instalar";

export function ficha(e: EstadoWeb, actual: Pestana, cuerpo: Html, titulo?: string): string {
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
        <div class="acciones">${w.url ?? e.publicacion?.web ? html`<a class="boton" href="${w.url ?? e.publicacion?.web}">Abrir la web</a>` : ""}${w.copia || w.config ? html`<a class="boton" href="/probar?web=${w.id}">Probar un cambio</a>` : ""}</div>
      </div>
      <nav class="pestanas">${pestanas.filter(([, , si]) => si).map(([p, t]) => html`<a href="/web/${w.id}${p === "resumen" ? "" : "/" + p}"${crudo(p === actual ? ' aria-current="page"' : "")}>${t}</a>`)}</nav></div>
      ${cuerpo}`,
  });
}

/** Ronda 5, mejora 13: cómo ha cambiado la cifra en la última semana («+3 esta semana»). */
export function evolucion(cambios: Pick<Paso, "fecha">[], ahora = Date.now()): Html {
  const semana = cambios.filter((p) => ahora - Date.parse(p.fecha) < 7 * 86400 * 1000).length;
  return semana ? html`<span class="evolucion">+${semana} esta semana</span>` : html``;
}

/**
 * Las cifras de fallos de la ficha. «Sin reglas» es el panel con el que se probó la web; si se sabe cuántas
 * reglas faltan en el panel de hoy (leído de GitHub), se dice eso en vez de dar por puestas todas.
 */
export function cifrasFallos(sinReglas: number, conReglas: number | undefined, reglas: number, sinPoner: number | undefined): [number | string, string][] {
  if (conReglas === undefined) return [[sinReglas, reglas && sinPoner === 0 ? "formas de romper la web antes de poner las reglas, que ya están en su panel" : "formas de romper la web desde el panel, sin reglas"]];
  const salida: [number | string, string][] = [[sinReglas, "formas de romper la web desde el panel, sin reglas"]];
  if (sinPoner === undefined) salida.push([conReglas, `con las ${reglas} reglas propuestas`]);
  else if (sinPoner === 0) salida.push([conReglas, `formas de romper con las ${reglas} reglas, que ya están en su panel`]);
  else salida.push([`${reglas - sinPoner} de ${reglas}`, `reglas propuestas puestas en su panel (con todas, ${conReglas} ${conReglas === 1 ? "fallo" : "fallos"})`]);
  return salida;
}

/** Cómo está la web, punto por punto, para la columna de la ficha. Lo que no se sabe no sale. */
export function comprobaciones(e: EstadoWeb, vigilancias: Vigilancia[] = []): { que: string; valor: string; tono: Tono; enlace?: string }[] {
  const pub = e.publicacion;
  const lista: ReturnType<typeof comprobaciones> = [];
  const visto = avisoPublicada(e, vigilancias, (que) => estaAceptado(e.web.id, { grave: false, donde: DONDE_VIGILANCIA, que })).aviso;
  const [valor, tono]: [string, Tono] = pub && !pub.responde ? ["No responde", "mal"] : visto ? [mayuscula(visto.que), visto.grave ? "mal" : "aviso"] : pub?.alDia === false ? ["Responde, con una versión vieja", "aviso"] : ["Funciona", "bien"];
  if (pub?.web) lista.push({ que: "La web en internet", valor, tono, enlace: pub.web });
  if (pub && pub.tipo !== "nada") lista.push({ que: "Última publicación", valor: mayuscula(PUBLICACION[pub.tipo][0]), tono: PUBLICACION[pub.tipo][1], enlace: pub.url });
  if (!e.repo || sinHistorial(e)) return lista;
  if (!e.repo.guardianInstalado) return [...lista, { que: "Guardián", valor: "No está instalado", tono: "neutro" }];
  lista.push({ que: "Guardián", valor: e.alDia === false ? "Hay una versión nueva" : "Al día", tono: e.alDia === false ? "acento" : "bien" });
  const protegido = e.repo.ramaContenido && e.repo.ramaPrincipal === "contenido";
  lista.push({ que: "Lo que guarda el cliente", valor: e.sinRevisar ? "A veces se salta el Guardián" : protegido ? "Pasa por el Guardián" : "No pasa por el Guardián", tono: e.sinRevisar ? "mal" : protegido ? "bien" : e.web.tipo === "prueba" ? "neutro" : "aviso" });
  if (e.reglas && e.reglasSinPoner !== undefined) lista.push({ que: "Reglas del panel", valor: `${e.reglas - e.reglasSinPoner} de ${e.reglas} puestas`, tono: e.reglasSinPoner ? "acento" : "bien", enlace: `/web/${e.web.id}/reglas` });
  return lista;
}

/** El bloque de la ficha cuando no queda nada urgente: del color de lo peor que haya en «cómo está la web». */
export function bloqueFicha(salud: { que: string; valor: string; tono: Tono }[], mejoras = salud.filter((c) => c.tono === "acento").length, hayCambios = false): Html {
  const de = (tono: Tono) => salud.filter((c) => c.tono === tono);
  const lista = (cs: typeof salud) => `${cs.map((c) => `${c.que}: ${c.valor[0].toLowerCase()}${c.valor.slice(1)}`).join(". ")}.`;
  if (de("mal").length) return bloque("mal", ICONO_ORDEN, "Algo no funciona", lista(de("mal")));
  if (de("aviso").length) return bloque("aviso", ICONO_ORDEN, `Hay ${cuantos(de("aviso").length, "cosa", "cosas")} que mirar`, lista(de("aviso")));
  return bloque("bien", ICONO_ORDEN, "Todo en orden", `${hayCambios ? "No hay nada que arreglar." : "El cliente todavía no ha cambiado nada. Cuando guarde algo en su panel, lo verás aquí."}${mejoras ? ` Hay ${cuantos(mejoras, "mejora lista", "mejoras listas")} para cuando quieras.` : ""}`);
}

/**
 * 22-12: lo primero de la ficha. Marcos abrió desde Pendiente algo en rojo y aquí ponía «Todo en orden». Ahora
 * salen las mismas cosas que en Pendiente, con el mismo botón, y «Todo en orden» solo si no queda nada urgente.
 */
export function porHacer(e: EstadoWeb, salud: { que: string; valor: string; tono: Tono }[], mirar: Html | string = ""): Html {
  const todo = pendientes([e]);
  const ps = todo.filter((p) => !p.puesta); // poner el Guardián no es un aviso: es el paso que toca
  const paso = todo.length > ps.length ? pasosPuesta(datosPuesta(e)).find((p) => p.estado === "ahora") : undefined;
  const urgentes = ps.filter((p) => p.urgencia < 3 && p.tono !== "acento").length;
  const visto = ps.filter((p) => p.tono === "acento").length; // esperan tu visto bueno: no hay nada roto
  const mejoras = ps.length - urgentes - visto;
  const cabeza = sinHistorial(e)
    ? fallo("No se puede leer el historial", `${mayuscula(e.errorGitHub!)}. La web sigue protegida: solo falla esta pantalla.`, ["/token", "Revisar la conexión"], e.errorGitHubTecnico)
    : urgentes
    ? bloque(ps.some((p) => p.urgencia === 1 && p.tono !== "acento") ? "mal" : "aviso", ICONO_ORDEN, `Hay ${cuantos(urgentes, "cosa", "cosas")} que arreglar`, "Es lo primero de la lista. El botón lo arregla o te lleva al sitio exacto.")
    : visto
      ? bloque("marca", ICONO_ORDEN, `${cuantos(visto, "cambio espera", "cambios esperan")} tu visto bueno`, "No hay nada roto. Míralo y, si está bien, se publica con un clic.")
      : salud.length && e.repo?.guardianInstalado
        ? bloqueFicha(salud, mejoras, cambiosDelCliente(e.pasos).length > 0)
        : paso
          ? bloque("marca", ICONO_ORDEN, `Ahora toca: ${paso.titulo[0].toLowerCase()}${paso.titulo.slice(1)}`, html`Es el siguiente paso para que el Guardián cuide esta web. <a class="boton" href="/web/${e.web.id}/instalar">Seguir</a>`)
          : "";
  return html`<section id="por-hacer" aria-label="Lo que tienes que hacer">${cabeza}${mirar}${ps.length ? html`<ul class="tareas">${ps.map((p) => filaDePendiente(p, true))}</ul>` : ""}</section>`;
}

export async function resumenWeb(w: Web): Promise<string> {
  const e = await estadoWeb(w);
  const r = e.resumen;
  const cambios = cambiosDelCliente(e.pasos);
  const frenados = cambios.filter((p) => p.estado === "frenado").length;
  const si = (b: boolean | undefined, s = "Sí", n = "No") => (b ? chip(s, "bien") : chip(n, "neutro"));
  const vigilancias = (await ultimaVigilancia().catch(() => undefined))?.webs;
  const salud = comprobaciones(e, vigilancias);
  const foto = pedirMiniatura(w.id, w.url ?? e.publicacion?.web) !== undefined;
  const cifras = html`<div class="cifras">
        ${r ? cifrasFallos(r.rompenRealistas, e.conReglas?.rompenRealistas, e.reglas, e.reglasSinPoner).map(([n, t]) => html`<a class="cifra cifra-enlace" href="/web/${w.id}/informe"><b>${n}</b><span>${t}</span></a>`) : ""}
        ${e.repo?.guardianInstalado ? html`<a class="cifra cifra-enlace" href="/web/${w.id}/historial"><b>${cambios.length}</b><span>${cambios.length === 1 ? "cambio revisado" : "cambios revisados"}${frenados ? html`, ${frenados} ${frenados === 1 ? "frenado" : "frenados"}` : ""}${evolucion(cambios)}</span></a>` : ""}
      </div>`;
  // un aviso leve de la web publicada se arregla desde aquí: mirarla o darlo por bueno (regla del 22-12)
  const leve = avisoPublicada(e, vigilancias ?? [], (que) => estaAceptado(w.id, { grave: false, donde: DONDE_VIGILANCIA, que })).aviso;
  const mirar = leve && !leve.grave ? html`<div class="acciones mirar-leve"><a class="boton boton-principal" href="${w.url ?? e.publicacion?.web}">Abrir la web y mirarlo</a>${botonAceptar(w, { donde: DONDE_VIGILANCIA, que: leve.que }, `/web/${w.id}`)}</div>` : "";
  const pasado = html`
      ${porHacer(e, salud, mirar)}
      ${cambios.length ? "" : cifras}
      <div class="ficha-dos">${cambios.length ? html`<div><h2>Último cambio del cliente</h2>${detalleCambio(w, cambios[0], e.pasos)}</div>` : ""}
      <div>${cambios.length > 1 ? html`<h2>Anteriores</h2><ul class="lista-cambios">${cambios.slice(1, 4).map((p) => filaCambio(w, p))}</ul><p class="tras-lista"><a href="/web/${w.id}/historial">Ver todos</a></p>` : ""}
      ${cambios.length ? html`<p class="tras-lista"><a href="/web/${w.id}/mensual">Informe del mes para el cliente</a></p>` : ""}
      ${tusCambios(w)}</div></div>`;
  return ficha(
    e,
    "resumen",
    html`
      ${
        salud.length
          ? html`<div class="ficha"><div class="ficha-principal">${pasado}</div>
        <aside class="ficha-lado" aria-label="Cómo está la web">
          ${foto ? html`<div class="tarjeta-foto"><img src="/web/${w.id}/portada.jpg" alt="Portada de ${w.nombre}, tal como se ve hoy"></div>` : ""}
          <dl class="salud">${salud.map((c) => html`<div>${punto(c.tono)}<dt>${c.que}</dt><dd>${c.enlace ? html`<a href="${c.enlace}">${c.valor}</a>` : c.valor}</dd></div>`)}</dl>
        </aside></div>`
          : pasado
      }
      ${cambios.length ? html`<h2>Cuánto aguanta la web</h2>${cifras}` : ""}
      <details class="plegado"><summary>Datos técnicos</summary>
      ${w.nota ? html`<p class="nota">${w.nota}</p>` : ""}
      <div class="caja">
        ${
          e.repo
            ? html`<dl class="lista-datos">
                <dt>Instalado</dt><dd>${si(e.repo.guardianInstalado)}</dd>
                <dt>Rama «contenido»</dt><dd>${si(e.repo.ramaContenido, "Existe", "No existe")}</dd>
                <dt>El panel guarda en</dt><dd>${e.repo.ramaPrincipal === "contenido" ? chip("contenido (pasa por el Guardián)", "bien") : chip(`${e.repo.ramaPrincipal} (no pasa por el Guardián)`, e.repo.guardianInstalado ? "aviso" : "neutro")}</dd>
                ${e.publicacion && e.publicacion.tipo !== "nada" ? html`<dt>Última publicación</dt><dd>${chip(...PUBLICACION[e.publicacion.tipo])}${e.publicacion.url ? html` <a href="${e.publicacion.url}">ver</a>` : ""}</dd>` : ""}
                ${e.publicacion?.web ? html`<dt>La web en internet</dt><dd><a href="${e.publicacion.web}">${e.publicacion.web}</a> ${e.publicacion.responde ? chip(e.publicacion.alDia === false ? "responde, pero no es la versión de main" : "responde", e.publicacion.alDia === false ? "aviso" : "bien") : chip("no responde", "mal")}</dd>` : ""}
                <dt>Repositorio</dt><dd><a href="${e.repo.url}">${w.repo}</a> ${e.repo.privado ? chip("privado") : chip("público")}</dd>
              </dl>`
            : html`<p class="nota">${e.errorGitHub ?? "Esta web no tiene repositorio en GitHub apuntado."}</p>`
        }
      </div>
      <div class="caja"><dl class="lista-datos">
        <dt>Configuración</dt><dd>${w.config ? html`<code>${w.config}</code>` : "—"}</dd>
        <dt>Resultados</dt><dd>${w.resultados ? html`<code>${w.resultados}</code>` : "—"}</dd>
        <dt>Copia de prueba</dt><dd>${w.copia ? html`<code>${w.copia}</code> ${existsSync(w.copia) ? "" : chip("no está en este ordenador", "neutro")}` : "—"}</dd>
      </dl></div></details>`,
  );
}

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

const ESTADO_PASO: Record<Paso["estado"], [string, Tono]> = {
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

/** Los cambios agrupados por día, en el orden en que llegan (del más nuevo al más viejo). */
function porDias(pasos: Paso[]): [string, Paso[]][] {
  const grupos = new Map<string, Paso[]>();
  for (const p of pasos) grupos.set(diaDe(p.fecha), [...(grupos.get(diaDe(p.fecha)) ?? []), p]);
  return [...grupos];
}

const hora = (iso: string) => new Date(iso).toLocaleTimeString("es-ES", { timeZone: "Europe/Madrid", hour: "2-digit", minute: "2-digit" });

/** Qué cambios enseña el historial. Por defecto, lo del cliente; lo que haces tú (o no toca el contenido), en «Tuyos». */
export function filtrarHistorial(pasos: Paso[], filtro: string | undefined): Paso[] {
  // (lo que el panel guardó en «main» también es del cliente, aunque se saltara el Guardián)
  const tuyo = (p: Paso) => (p.rama !== "contenido" && !p.directo) || p.estado === "sin-cambios";
  if (filtro === "todo") return pasos;
  if (filtro === "tuyos") return pasos.filter(tuyo);
  if (filtro === "frenados") return pasos.filter((p) => p.estado === "frenado");
  return pasos.filter((p) => !tuyo(p));
}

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
function dondeCambio(p: Paso): string {
  const r = p.resultado;
  return r?.avisos.find((a) => a.grave)?.donde ?? r?.cambios[0]?.campo ?? tituloLegible(p.titulo);
}

function motivo(p: Paso): string {
  const a = p.resultado?.avisos.find((x) => x.grave);
  return a ? `${a.que[0].toUpperCase()}${a.que.slice(1)}.` : "";
}

const etiqueta = (p: Paso) => html`<span class="etiqueta">${estado(ESTADO_PASO[p.estado][1], ESTADO_PASO[p.estado][0])}</span>`;

/** Una línea de «Últimos cambios»: lleva al detalle. */
function filaCambio(w: Web, p: Paso, nombre?: string): Html {
  return html`<li><a href="/web/${w.id}/historial?cambio=${p.id}">${etiqueta(p)}<span class="fila-que">${ruta(dondeCambio(p))}${nombre ? html` <span class="nota">en ${nombre}</span>` : ""}</span><span class="nota">${cuando(p.fecha)}</span></a></li>`;
}

/** El detalle de un cambio: qué pasó, qué hay que hacer y la puerta. */
function detalleCambio(w: Web, p: Paso, pasos: Paso[]): Html {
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

export async function historialWeb(w: Web, filtro?: string, cambio?: string): Promise<string> {
  const e = await estadoWeb(w);
  const cambios = cambiosDelCliente(e.pasos);
  if (filtro === "cliente") filtro = undefined; // el antiguo «Solo del cliente» es ahora lo de siempre
  // si se pide un cambio que no está en este filtro (un enlace a algo tuyo), se enseña todo
  if (cambio && !filtrarHistorial(e.pasos, filtro).some((p) => String(p.id) === cambio)) filtro = "todo";
  const pasos = filtrarHistorial(e.pasos, filtro);
  const saltados = e.pasos.filter((p) => p.estado === "sin-revisar").length;
  const pedido = pasos.find((p) => String(p.id) === cambio);
  const elegido = pedido ?? pasos.find((p) => cambios.includes(p) || p.estado === "sin-revisar") ?? pasos[0];
  const base = `/web/${w.id}/historial`;
  const enlace = (f: string | undefined, t: string) => html`<a href="${base}${f ? "?ver=" + f : ""}"${crudo(f === filtro ? ' aria-current="page"' : "")}>${t}</a>`;
  return ficha(
    e,
    "historial",
    html`
      <div class="barra-historial"><nav class="filtros" aria-label="Filtrar">${enlace(undefined, "Del cliente")}${enlace("frenados", "Frenados")}${enlace("tuyos", "Tuyos")}${enlace("todo", "Todo")}</nav>
        <div class="acciones"><a class="boton" href="/web/${w.id}/mensual">Informe del mes</a><a class="boton" href="/web/${w.id}/deshacer">Deshacer…</a><form method="post" action="/actualizar"><button class="boton" type="submit">Actualizar</button></form></div></div>
      ${e.errorGitHub ? fallo("No se puede leer GitHub", `${mayuscula(e.errorGitHub)}. La web sigue protegida: solo falla esta pantalla.`, ["/token", "Revisar la conexión"], e.errorGitHubTecnico) : ""}
      ${
        elegido
          ? html`<div class="doble${pedido ? " doble-elegido" : ""}">
        <div class="doble-lista">
          <p class="nota">${!cambios.length && saltados ? "" : html`${cambios.length} ${cambios.length === 1 ? "cambio revisado" : "cambios revisados"}: ${cuantos(cambios.filter((p) => p.estado.startsWith("publicado")).length, "publicado", "publicados")} y ${cuantos(cambios.filter((p) => p.estado === "frenado").length, "frenado", "frenados")}. `}${saltados ? `${cuantos(saltados, "cambio se publicó", "cambios se publicaron")} sin revisar.` : ""}</p>
          ${porDias(pasos).map(([dia, delDia]) => html`<h2 class="dia">${dia}</h2><ul>${delDia.map((p) => html`<li><a href="${base}?${filtro ? `ver=${filtro}&` : ""}cambio=${p.id}"${crudo(p === elegido ? ' aria-current="true"' : "")}>${punto(ESTADO_PASO[p.estado][1])}<span class="fila-que">${p.estado === "sincronizado" && !p.directo ? "Marcos cambió la web" : ruta(dondeCambio(p))}</span><span class="fila-estado"><span class="chip chip-${ESTADO_PASO[p.estado][1]}">${ESTADO_PASO[p.estado][0]}</span> · <span title="${fecha(p.fecha)}">${hora(p.fecha)}</span></span></a></li>`)}</ul>`)}
        </div>
        <div class="doble-detalle"><a class="doble-volver" href="${base}${filtro ? "?ver=" + filtro : ""}">← Todos los cambios</a>${cambio && !pedido ? html`<p class="nota cambio-no-esta" role="status">Ese cambio no está en el historial de esta web (puede ser de otra web o muy antiguo). Te enseño el último.</p>` : ""}${detalleCambio(w, elegido, e.pasos)}</div>
      </div>`
          : e.errorGitHub
            ? ""
            : filtro === "frenados"
              ? vacio("Ningún cambio frenado", "Todo lo que ha cambiado el cliente ha pasado la revisión.", [base, "Ver lo del cliente"], "nada-pendiente")
              : filtro === "tuyos" || filtro === "todo"
                ? vacio("Todavía no hay cambios", "Cuando tú o el cliente cambiéis la web, aparecerá aquí.", undefined, "sin-cambios")
                : vacio("El cliente todavía no ha cambiado nada", "Cuando edite su web desde el panel, aquí verás si el cambio pasó o se frenó. Lo que cambias tú está en «Tuyos».", [`${base}?ver=tuyos`, "Ver lo tuyo"], "sin-cambios")
      }`,
    `Historial · ${w.nombre}`,
  );
}

export async function correoWeb(w: Web, id: number): Promise<string | undefined> {
  const e = await estadoWeb(w);
  const p = e.pasos.find((x) => x.id === id);
  if (!p?.resultado || !["frenado", "publicado-con-avisos"].includes(p.resultado.veredicto)) return undefined; // los demás no llevan correo
  const frenado = p.resultado.veredicto === "frenado";
  // el mismo correo que manda el Guardián; las imágenes adjuntas solo están en el de verdad
  const cfg = configDe(w);
  const correo = htmlDelCorreo({ web: w.nombre, avisos: p.resultado.avisos, cambios: p.resultado.cambios, panel: w.repo && panelDe(w.repo), marca: cfg.marca });
  return ficha(
    e,
    "historial",
    html`
      <p class="subtitulo" style="margin-bottom:20px">Así le llega al cliente el aviso de este cambio${frenado ? " frenado" : ", que se publicó con algo raro"} (${fecha(p.fecha)}). El de verdad lleva además las capturas. Con copia oculta a Marcos. Solo se envía si la web tiene puestos los datos del correo en GitHub.</p>
      <div class="correo">
        <dl class="correo-cabeza"><dt>De</dt><dd>Tu web</dd><dt>Para</dt><dd>el cliente</dd><dt>Asunto</dt><dd><strong>${frenado ? "Tu último cambio en la web no se ha publicado" : "Tu cambio ya está en la web, pero mira esto"}</strong></dd></dl>
        <iframe class="correo-hoja" title="El correo" srcdoc="${correo}" sandbox></iframe>
      </div>
      <p class="no-imprimir" style="margin-top:16px"><a href="/web/${w.id}/historial">← Volver al historial</a></p>`,
    `Correo · ${w.nombre}`,
  );
}

/** La pestaña «Guardián» de una web que ya lo tiene: qué versión lleva, qué hace por ella y el botón de actualizar. */
export function guardianPuesto(w: Web, e: EstadoWeb): Html {
  const version = e.repo?.version?.fecha ? `Versión del ${fecha(e.repo.version.fecha, false)}.` : "";
  const cabeza =
    e.alDia === false
      ? bloque("marca", ICONO_ORDEN, "Hay una versión nueva del Guardián", `La web sigue protegida con la que tiene. ${version}`)
      : bloque("bien", ICONO_ORDEN, "El Guardián está al día", `Revisa cada cambio del cliente antes de publicarlo. ${version}`);
  const boton = e.propuestaGuardian
    ? html`<p><a class="boton boton-principal" href="${e.propuestaGuardian}">Aceptar la actualización en GitHub</a></p>`
    : e.alDia === false
      ? html`<form class="acciones" method="post" action="/web/${w.id}/guardian"><button class="boton boton-principal" type="submit">Actualizar el Guardián</button> <span class="nota">Prepara una propuesta en GitHub. La web no cambia hasta que la aceptes.</span></form>`
      : "";
  return html`${cabeza}${boton}
    <h2>Qué hace en esta web</h2>
    <ul class="lista-guardian">
      <li>${punto(e.repo?.ramaContenido ? "bien" : "aviso")}<span>Revisa lo que el cliente guarda en su panel y, si rompe la web, no lo publica y le explica cómo arreglarlo.</span></li>
      <li>${punto("bien")}<span>Si está bien, lo publica solo. Tarda unos 4 minutos: espera 3 por si guarda algo más y revisa todo junto.</span></li>
      <li>${punto("bien")}<span>Guarda cada cambio, para poder <a href="/web/${w.id}/deshacer">deshacerlo</a>.</span></li>
    </ul>`;
}

export async function instalarWeb(w: Web): Promise<string> {
  // aquí se vuelve de GitHub después de cada paso: se lee de nuevo, para no enseñar lo de hace cinco minutos
  if (w.repo) releer(w.repo);
  const e = await estadoWeb(w);
  const puesto = !!e.repo?.guardianInstalado;
  const carpeta = join(w.resultados!, "instalar");
  const leeme = existsSync(join(carpeta, "LEEME.md")) ? readFileSync(join(carpeta, "LEEME.md"), "utf-8") : "";
  const archivos: string[] = [];
  const recorrer = (d: string) => {
    for (const f of readdirSync(d)) {
      const r = join(d, f);
      if (f === "herramienta") archivos.push(relative(carpeta, r) + "/ (copia de la herramienta)");
      else if (statSync(r).isDirectory()) recorrer(r);
      else archivos.push(relative(carpeta, r));
    }
  };
  if (existsSync(carpeta)) recorrer(carpeta);
  const piezas = html`
      <div class="rejilla-2">
        <div class="caja">${markdown(leeme.replace(/^# .*\n/, "").replace(/^##(#?) /gm, "#$1 "))}</div>
        <div class="caja">
          <h2 style="margin-top:0">Archivos preparados</h2>
          <p class="nota">En <code>${carpeta}</code>. Se copian tal cual en la web.</p>
          <ul>${archivos.map((a) => html`<li><code>${a}</code></li>`)}</ul>
        </div>
      </div>`;
  const pasos = w.repo && e.repo ? pasosPuesta(datosPuesta(e, await propuestasDePuesta(w.repo))) : [];
  const falta = pasos.some((p) => p.estado === "ahora");
  return ficha(
    e,
    "instalar",
    html`
      ${falta ? listaPuesta(pasos) : ""}
      ${puesto && (!falta || e.alDia === false) ? guardianPuesto(w, e) : ""}
      <details class="plegado"${falta || puesto ? "" : crudo(" open")}><summary>${puesto ? "Cómo se genera la web y archivos preparados" : falta ? "Ponerlo a mano, sin los botones" : "Archivos preparados"}</summary>${piezas}</details>`,
    `${puesto ? "Guardián" : "Instalar"} · ${w.nombre}`,
  );
}

/** Lo que se sabe de la web, para decidir qué paso toca (puesta-en-marcha.ts). */
function datosPuesta(e: EstadoWeb, propuestas: { propuestaReglas?: string; propuestaGuardian?: string } = {}) {
  return {
    id: e.web.id,
    repo: e.web.repo!,
    revisada: !!e.resumen,
    fallos: e.resumen?.rompenRealistas,
    reglas: e.reglas,
    sinPoner: e.reglasSinPoner,
    instalado: !!e.repo?.guardianInstalado,
    ramaContenido: e.repo?.ramaContenido,
    ramaPrincipal: e.repo?.ramaPrincipal ?? "main",
    correo: e.correo,
    cambios: guardadosEnElPanel(e.pasos),
    ...propuestas,
  };
}

/** Las propuestas que ya están hechas y esperan en GitHub: entonces lo que toca es aceptarlas, no hacer otra. */
async function propuestasDePuesta(repo: string) {
  const [propuestaReglas, propuestaGuardian] = await Promise.all(["guardian-reglas", "guardian-instalar"].map((r) => propuestaAbierta(repo, r, "").catch(() => undefined)));
  return { propuestaReglas, propuestaGuardian };
}

/** La lista de pasos: el que toca, abierto y en lima; los hechos, con su marca; los demás se pueden abrir igual. */
export function listaPuesta(pasos: PasoPuesta[]): Html {
  const hechos = pasos.filter((p) => p.estado === "hecho").length;
  const boton = (p: PasoPuesta) => {
    const clase = p.estado === "ahora" ? "boton boton-principal" : "boton";
    if (!p.boton) return "";
    return p.boton.enviar ? html`<form method="post" action="${p.boton.url}"><button class="${clase}" type="submit">${p.boton.texto}</button></form>` : html`<p><a class="${clase}" href="${p.boton.url}">${p.boton.texto}</a></p>`;
  };
  const datosCorreo = html`<dl class="datos-correo">${DATOS_CORREO.map(([n, q]) => html`<div><dt><code>${n}</code></dt><dd>${q}</dd></div>`)}</dl>
    <p class="nota">La contraseña de aplicación se crea en <a href="https://myaccount.google.com/apppasswords">tu cuenta de Google</a>. Hace falta tener puesta la verificación en dos pasos.</p>`;
  return html`<h2 class="titulo-puesta">Paso a paso <span>${hechos} de ${pasos.length} hechos</span></h2>
    <ol class="puesta">${pasos.map(
      (p, i) => html`<li class="puesta-${p.estado}"><details id="${p.id}"${p.estado === "ahora" ? crudo(" open") : ""}>
        <summary><span class="puesta-numero" aria-hidden="true">${p.estado === "hecho" ? crudo(MARCA_HECHO) : i + 1}</span><strong>${p.titulo}</strong><span class="puesta-estado">${{ hecho: "Hecho", ahora: "Ahora", luego: "", opcional: "Cuando quieras" }[p.estado]}</span></summary>
        <div><p>${p.texto}</p>${p.id === "correo" ? datosCorreo : ""}${boton(p)}</div>
      </details></li>`,
    )}</ol>`;
}

const MARCA_HECHO = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m3.5 8.5 3 3 6-7"/></svg>`;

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

/** Lo que se enseña si una propuesta no sale. Casi siempre es que al token le falta permiso (GitHub contesta 401, 403 o 404). */
function noSePudoProponer(err: any, titulo: string, volver: [string, string]): Html {
  return err instanceof ErrorGitHub && [403, 404].includes(err.estado) && !err.hasta
    ? fallo("GitHub no deja proponer el cambio", "El token necesita permiso de escritura en «Contents», «Pull requests» y «Workflows» de este repositorio.", ["/token", "Cambiar el token"], err.message)
    : fallo(titulo, enClaro(err), volver, err.message === enClaro(err) ? undefined : err.message);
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

/** El mes que se pide («2026-12») o, si no vale, el de hoy. */
const mesValido = (mes?: string) => (mes && /^\d{4}-(0[1-9]|1[0-2])$/.test(mes) ? mes : diaAqui(new Date()).slice(0, 7));

/** Mirar los enlaces, el candado y el dominio tarda unos segundos: se guarda diez minutos, para cambiar de mes al momento. */
const saludes = new Map<string, { hasta: number; texto: Promise<string> }>();
function saludReciente(web?: string): Promise<string> {
  const guardada = saludes.get(web ?? "");
  if (guardada && guardada.hasta > Date.now()) return guardada.texto;
  const texto = saludDeLaWeb(web);
  saludes.set(web ?? "", { hasta: Date.now() + 600_000, texto });
  return texto;
}

/**
 * La hoja del mes, con la marca de .guardian.json si la web tiene copia local. Es la misma en pantalla y en el PDF.
 * La ficha solo trae los últimos 25 cambios: aquí se leen 100, como en el informe que se manda solo, para que un mes
 * con mucho movimiento (o uno anterior) salga entero.
 */
async function hojaDelMes(w: Web, e: EstadoWeb, mes: string): Promise<string> {
  const cfg = configDe(w);
  const carpeta = w.copia ?? (w.config ? dirname(w.config) : ".");
  // sin poder leer el historial no se hace: le diría al cliente «No has hecho cambios este mes»
  if (e.errorGitHub && !e.repo) throw new Error(e.errorGitHub);
  const pasos = w.repo && e.repo?.guardianInstalado ? await historial(w.repo, 100) : e.pasos;
  const md = informeMensual(w.nombre, mes, pasos) + (await saludReciente(w.url ?? e.repo?.web));
  return htmlDelInforme(md, cfg.marca ?? {}, carpeta, cifrasDelMes(mes, pasos));
}

/** Ronda 6, mejora 4: el informe del mes en PDF. */
export async function informeMensualPdf(w: Web, pedido?: string): Promise<{ datos: Buffer; nombre: string }> {
  const mes = mesValido(pedido);
  const temporal = mkdtempSync(join(tmpdir(), "informe-"));
  try {
    const salida = join(temporal, "informe.pdf");
    const hoja = await hojaDelMes(w, await estadoWeb(w), mes).catch((err) => {
      throw new Error(`No se ha podido leer el historial de la web: ${enClaro(err, w.repo)}`);
    });
    await pdfDelInforme(hoja, salida);
    return { datos: readFileSync(salida), nombre: `informe-${w.id}-${mes}.pdf` };
  } finally {
    rmSync(temporal, { recursive: true, force: true });
  }
}

export async function mensualWeb(w: Web, pedido?: string): Promise<string> {
  const e = await estadoWeb(w);
  const mes = mesValido(pedido);
  // el informe se manda con el mes ya acabado: hace falta poder ir a los anteriores
  const hoy = mesValido();
  const meses = [0, 1, 2].map((n) => new Date(Date.UTC(Number(hoy.slice(0, 4)), Number(hoy.slice(5)) - 1 - n, 1)).toISOString().slice(0, 7));
  const hoja = await hojaDelMes(w, e, mes).catch((err) => err as Error);
  if (typeof hoja !== "string")
    return ficha(e, "historial", fallo("No se puede hacer el informe", `${mayuscula(enClaro(hoja, w.repo))}. Sin leer los cambios del mes, le diría al cliente cosas que no son.`, ["/token", "Revisar la conexión"], hoja.message), `Informe del mes · ${w.nombre}`);
  return ficha(
    e,
    "historial",
    html`
      <p class="subtitulo" style="margin-bottom:20px">Para mandárselo al cliente cuando acabe el mes. Sale de los cambios que ha hecho en su panel.</p>
      <div class="dos-columnas carta-pantalla">
        <div class="lado-mes">
          <ul class="meses">${meses.map((m) => html`<li><a href="/web/${w.id}/mensual?mes=${m}"${crudo(m === mes ? ' aria-current="page"' : "")}>${mayuscula(nombreDelMes(m))}${m === hoy ? html` <small>sin acabar</small>` : ""}</a></li>`)}</ul>
          <p><a class="boton boton-principal" href="/web/${w.id}/mensual.pdf?mes=${mes}">Descargar el PDF</a></p>
          <p class="nota">Con el flujo «Informe del mes» instalado en la web, el día 1 te llega solo por correo.</p>
          <p><a href="/web/${w.id}/historial">← Volver al historial</a></p>
        </div>
        <div class="hoja-previa hoja-mes"><iframe title="Informe de ${nombreDelMes(mes)}" srcdoc="${hoja}" sandbox></iframe></div>
      </div>`,
    `Informe del mes · ${w.nombre}`,
  );
}

/** Abre la pull request para instalar o poner al día el Guardián, y cuenta qué ha pasado. */
export async function proponerGuardian(w: Web): Promise<string> {
  const e = await estadoWeb(w, false);
  let cuerpo: Html;
  try {
    if (!w.repo) throw new Error("Esta web no tiene repositorio de GitHub apuntado.");
    const instalado = e.repo?.guardianInstalado;
    if (!instalado && !e.instalar) throw new Error("Primero hay que preparar la web (Añadir web) para tener sus archivos de instalación.");
    const flujoActual = (await leerArchivo(w.repo, ".github/workflows/guardian.yml", "main", true)) ?? "";
    const archivos = instalado ? archivosParaActualizar(flujoActual) : archivosParaInstalar(join(w.resultados!, "instalar"), ".", !(await leerArchivo(w.repo, ".pages.yml", "main", true)));
    // ronda 6: informe del mes, actualizaciones probadas solas y dependabot.yml (según lo que usa la web)
    for (const [ruta, datos] of flujosExtra(await archivosDeLaRaiz(w.repo).catch(() => []), flujoActual || archivos.get(".github/workflows/guardian.yml")?.toString() || "")) archivos.set(ruta, datos);
    // si la web tiene lista de lo que no se publica (se publica desde la raíz), que no publique lo del Guardián
    const ignorar = await leerArchivo(w.repo, ".assetsignore", "main", true);
    const ignorarNuevo = ignorar === undefined ? undefined : assetsIgnoreConGuardian(ignorar);
    if (ignorarNuevo) archivos.set(".assetsignore", Buffer.from(ignorarNuevo));
    // ronda 7: los botones del cliente en su panel (deshacer y volver a revisar), si todavía no los tiene
    const panel = archivos.get(".pages.yml")?.toString("utf-8") ?? (await leerArchivo(w.repo, ".pages.yml", "main", true));
    const panelNuevo = panel && conBotones(panel);
    if (panelNuevo) archivos.set(".pages.yml", Buffer.from(panelNuevo));
    const v = versionLocal();
    const url = await abrirPullRequest(w.repo, {
      rama: instalado ? "guardian-actualizar" : "guardian-instalar",
      titulo: instalado ? `Guardián: poner al día (versión del ${v.fecha})` : "Guardián: revisar los cambios del panel antes de publicarlos",
      cuerpo: [
        instalado ? "Pone al día la copia del Guardián que lleva la web. Se conservan su flujo de publicar y sus paquetes." : "Instala el Guardián: revisa cada cambio del panel (rama `contenido`) antes de pasarlo a `main`.",
        "",
        `- Versión de la herramienta: \`${v.huella}\` (${v.fecha})`,
        `- Archivos: ${archivos.size}`,
        panelNuevo ? "- En el panel del cliente salen dos botones: «Deshacer mi último cambio» y «Volver a revisar mi web»" : "",
        instalado ? "" : "\nDespués de aceptarla, vuelve a la app: en «Instalar el Guardián» te dice el paso que sigue. La rama `contenido` se crea sola.",
        "",
        "Propuesta hecha desde la app del Guardián.",
      ].join("\n"),
      archivos,
      renovar: CARPETA_HERRAMIENTA,
    });
    cuerpo = html`<section class="caja"><p>${punto("bien")}<strong>Ya casi está: falta aceptarla.</strong> Abre la propuesta y pulsa el botón verde «Merge pull request» y luego «Confirm merge». Hasta entonces la web no cambia.</p><p><a class="boton boton-principal" href="${url}">Abrir la propuesta en GitHub</a> ${instalado ? html`<a class="boton" href="/pendiente">Volver a Pendiente</a>` : html`<a class="boton" href="/web/${w.id}/instalar">Ya la he aceptado</a>`}</p></section>`;
  } catch (err: any) {
    const yaAlDia = err instanceof ErrorGitHub && err.estado === 200; // «No hay nada que cambiar»
    cuerpo = yaAlDia
      ? html`<section class="caja"><p>${punto("bien")}<strong>La web ya está al día.</strong> Ya lleva esta versión del Guardián (seguramente aceptaste la propuesta hace un momento). No hace falta hacer nada.</p><p><a class="boton" href="/web/${w.id}">Volver a la web</a></p></section>`
      : noSePudoProponer(err, "No se ha podido preparar la propuesta", [`/web/${w.id}`, "Volver"]);
  }
  return ficha(e, e.repo?.guardianInstalado ? "resumen" : "instalar", cuerpo, `Guardián · ${w.nombre}`);
}

/** Idea 3 (ronda 4): el último repaso de los cambios de Marcos y el botón para repasar. */
function tusCambios(w: Web): Html {
  if (!w.repo || !w.config || !w.resultados) return html``;
  const r = leerRegresion(w);
  const lista = (t: string, xs: { campo: string; rotura: string }[]) => (xs.length ? html`<p class="nota" style="margin:8px 0 0">${t}</p><ul>${xs.slice(0, 8).map((x) => html`<li><code>${x.campo}</code> (${ROTURAS[x.rotura] ?? x.rotura})</li>`)}${xs.length > 8 ? html`<li>y ${xs.length - 8} más</li>` : ""}</ul>` : "");
  return html`<h2 id="tus-cambios">Tus cambios en la web</h2>
    <div class="caja">
      ${r ? html`<p>${punto(r.rotasSinTocar?.length ? "mal" : r.nuevos.length ? "aviso" : "bien")}<strong>${fraseComparacion(r)}</strong> <span class="nota">Repasado ${cuando(r.cuando)}.</span></p>
        ${r.rotasSinTocar?.length ? html`<ul>${r.rotasSinTocar.map((x) => html`<li>${x.detalle}${x.arreglo ? html`<br><span class="nota">${x.arreglo}</span>` : ""}</li>`)}</ul>` : ""}
        ${lista("Se rompen ahora y antes no:", r.nuevos)}${lista("Ya no se rompen:", r.arreglados)}
        ${r.mismasPruebas ? "" : html`<p class="nota">Ojo: las dos pasadas no probaron los mismos cambios raros (el Cliente Torpe ha aprendido casos nuevos); lo justo es volver a preparar la web.</p>`}`
      : html`<p class="nota">Cuando cambies el código de la web (no el contenido), repásala: el Cliente Torpe prueba la versión de hoy y te dice si algún campo aguanta menos que antes.</p>`}
      <form method="post" action="/web/${w.id}/repasar"><button class="boton" type="submit">Repasar mi último cambio</button></form>
    </div>`;
}

const ROTURAS: Record<string, string> = { "se-sale": "se sale de la pantalla", "no-publica": "la web no se genera", "recurso-roto": "foto o archivo que no existe", despliegue: "no se puede subir", "error-js": "error en la página", "texto-tecnico": "sale texto técnico", frenado: "la web lo frena" };

const PUBLICACION: Record<string, [string, Tono]> = { bien: ["terminó bien", "bien"], "en-curso": ["en curso", "acento"], fallo: ["falló: el cambio no está en internet", "mal"], "no-empezo": ["no ha empezado", "mal"], nada: ["", "neutro"] };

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
async function panelActual(w: Web, reglas: Regla[], fresco = false): Promise<{ texto?: string; deLaWeb: boolean; puestas: boolean[] }> {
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

/** Idea 7 (ronda 4): ¿acertó el Guardián? Lo marca Marcos, para medir las falsas alarmas en uso real. */
function botonesVeredicto(w: Web, p: Paso): Html {
  if (p.estado !== "frenado" && p.estado !== "publicado-con-avisos") return html``;
  const m = leerMarcas().find((x) => x.web === w.id && x.paso === p.id);
  const boton = (si: boolean, texto: string) => html`<button class="boton${m && m.acierto === si ? " boton-principal" : ""}" type="submit" name="acierto" value="${si ? "si" : "no"}"${crudo(m && m.acierto === si ? ' aria-pressed="true"' : ' aria-pressed="false"')}>${texto}</button>`;
  return html`<form class="veredicto" method="post" action="/web/${w.id}/veredicto/${p.id}"><span class="nota veredicto-pregunta">¿Acertó el Guardián?</span>${boton(true, "Sí, era un fallo")}${boton(false, "No era un fallo")}</form>`;
}
