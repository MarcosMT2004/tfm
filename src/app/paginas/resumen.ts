// La pestaña «Resumen» de una web: lo que hay que hacer, el último cambio del cliente y cómo está la web.
import { existsSync } from "node:fs";
import { textoFragilidad } from "../../cliente-torpe/fragilidad.js";
import { fraseComparacion } from "../../cliente-torpe/regresion.js";
import type { Vigilancia } from "../../vigilar/vigilar.js";
import { pendientes } from "../bandeja.js";
import { cambiosDelCliente, estadoWeb, EstadoWeb, sinHistorial } from "../estado.js";
import { type Paso, ultimaVigilancia } from "../github.js";
import { ICONO_ORDEN } from "../iconos.js";
import { pedirMiniatura } from "../miniatura.js";
import { pasosPuesta } from "../puesta-en-marcha.js";
import { Web } from "../registro.js";
import { leerRegresion } from "../repasar.js";
import { avisoPublicada } from "../semaforo.js";
import { bloque, chip, cuando, cuantos, fallo, html, Html, mayuscula, punto, type Tono } from "../vista.js";
import { filaDePendiente } from "./bandeja.js";
import { detalleCambio, filaCambio } from "./cambio.js";
import { botonAceptar, dadoPorBueno, DONDE_VIGILANCIA, ficha } from "./ficha.js";
import { datosPuesta } from "./guardian.js";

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
  const visto = avisoPublicada(e, vigilancias, dadoPorBueno(e.web)).aviso;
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
  const visto = ps.filter((p) => p.tono === "acento" && p.urgencia < 3).length; // esperan tu visto bueno: no hay nada roto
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
  const leve = avisoPublicada(e, vigilancias ?? [], dadoPorBueno(w)).aviso;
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
        ${r ? html`<dt>Campos que se pueden romper</dt><dd>${textoFragilidad(r, e.conReglas)}</dd>` : ""}
        <dt>Configuración</dt><dd>${w.config ? html`<code>${w.config}</code>` : "—"}</dd>
        <dt>Resultados</dt><dd>${w.resultados ? html`<code>${w.resultados}</code>` : "—"}</dd>
        <dt>Copia de prueba</dt><dd>${w.copia ? html`<code>${w.copia}</code> ${existsSync(w.copia) ? "" : chip("no está en este ordenador", "neutro")}` : "—"}</dd>
      </dl></div></details>`,
  );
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
