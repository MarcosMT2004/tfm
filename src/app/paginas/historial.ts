// La pestaña «Historial» de una web y el correo que recibe el cliente por un cambio.
import { htmlDelCorreo } from "../../guardian/correo.js";
import { cambiosDelCliente, estadoWeb } from "../estado.js";
import type { Paso } from "../github.js";
import { panelDe } from "../puesta-en-marcha.js";
import { configDe, Web } from "../registro.js";
import { crudo, cuantos, diaDe, fallo, fecha, html, mayuscula, punto, ruta, vacio } from "../vista.js";
import { detalleCambio, dondeCambio, ESTADO_PASO } from "./cambio.js";
import { ficha } from "./ficha.js";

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
