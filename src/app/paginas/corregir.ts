// Pantalla «Corregir el cambio» (24-12): lo que ha frenado el Guardián se arregla aquí mismo, sin abrir el panel ni
// esperar a que el cliente lo haga. Se prepara una propuesta para «contenido»; al aceptarla, el Guardián lo revisa otra vez.
import { aplicarCorrecciones, camposPorCorregir, type CampoACorregir } from "../corregir.js";
import { bajarContenido } from "../contenido-web.js";
import { cambiosDelCliente, estadoWeb } from "../estado.js";
import { abrirPullRequest, type Paso } from "../github.js";
import { panelDe } from "../puesta-en-marcha.js";
import type { Web } from "../registro.js";
import { aVerla, crudo, fallo, html, type Html, mayuscula, punto, ruta, sinAyudas, vacio } from "../vista.js";
import { noSePudo, ramaNueva } from "./comun.js";
import { ficha } from "./ficha.js";

/** Se corrige lo último que ha guardado el cliente: un cambio anterior ya lo ha tapado el siguiente. */
export const sePuedeCorregir = (w: Web, p: Paso, pasos: Paso[]) =>
  !!w.repo && !!p.resultado?.avisos.length && (p.estado === "frenado" || p.estado === "publicado-con-avisos") && cambiosDelCliente(pasos)[0]?.id === p.id;

function casilla(c: CampoACorregir, escrito: string | undefined, error: string | undefined): Html {
  const id = `v|${c.clave}`, valor = escrito ?? c.valor;
  const maximo = c.def?.options?.maxlength;
  const opciones = c.def?.type === "boolean" ? ["sí", "no"] : (c.def?.options?.values ?? []).map((o) => (typeof o === "string" ? o : o.value));
  const ayuda = c.def?.type === "image" || c.def?.type === "file" ? "Es la dirección de un archivo que ya esté en la web. Para subir otro, abre el panel." : maximo ? `Caben ${maximo} letras.` : "";
  return html`<section class="bloque campo corregir-campo">
    <label for="${id}">${ruta(c.etiqueta)}</label>
    ${c.aviso ? html`<p class="corregir-motivo">${punto(c.aviso.grave ? "mal" : "aviso")}<span>${mayuscula(c.aviso.que)}. ${mayuscula(c.aviso.hacer)}.</span></p>` : ""}
    <input type="hidden" name="era|${c.clave}" value="${c.valor}">
    ${
      opciones.length
        ? html`<select id="${id}" name="${id}">${[...new Set([valor, ...opciones])].map((o) => html`<option${crudo(o === valor ? " selected" : "")}>${o}</option>`)}</select>`
        : html`<textarea id="${id}" name="${id}" rows="${Math.min(8, Math.max(1, Math.ceil(valor.length / 80), valor.split("\n").length))}"${crudo(error ? ' aria-invalid="true"' : "")}>${valor}</textarea>`
    }
    ${error ? html`<p class="error">No se puede guardar así: ${error}.</p>` : ""}
    <div class="corregir-pie">${c.publicado !== undefined && c.publicado !== valor ? html`<button type="button" class="boton boton-chico" data-como-estaba="${c.publicado}">Dejarlo como estaba</button>` : ""}${ayuda ? html`<span class="nota">${ayuda}</span>` : ""}</div>
  </section>`;
}

/** Sin `v`, la pantalla; con `v`, lo que se ha escrito: si está bien, prepara la propuesta y lleva a verla. */
export async function corregirCambio(w: Web, id: number, v?: Record<string, string>): Promise<string | { estado: number; html: string } | { redirigir: string } | undefined> {
  if (!w.repo) return undefined;
  const e = await estadoWeb(w);
  const volver = `/web/${w.id}/historial?cambio=${id}`;
  const p = e.pasos.find((x) => x.id === id);
  const salida = (cuerpo: Html) => ficha(e, "historial", cuerpo, `Corregir · ${w.nombre}`);
  const mal = (cuerpo: Html) => ({ estado: 400, html: salida(cuerpo) });
  if (!p?.resultado) return mal(fallo("No se encuentra ese cambio", e.errorGitHub ?? "No está en el historial de esta web.", [volver, "Volver"]));
  if (!sePuedeCorregir(w, p, e.pasos)) return mal(fallo("Este cambio ya no se puede corregir", "El cliente ha guardado algo después. Mira el último cambio del historial.", [`/web/${w.id}/historial`, "Ver el último"]));
  try {
    const [publicada, delCliente] = await Promise.all([bajarContenido(w.repo, "main", true), bajarContenido(w.repo, "contenido", true)]);
    const { frenados, otros } = camposPorCorregir(publicada.carpeta, delCliente.carpeta, p.resultado.avisos);
    const campos = [...frenados, ...otros];
    const r = v && aplicarCorrecciones(delCliente.carpeta, campos, v);
    if (r?.archivos.size)
      return aVerla(w, await abrirPullRequest(w.repo, {
        rama: ramaNueva("corregir"),
        base: "contenido",
        titulo: r.cambiados.length === 1 ? `Corregir «${sinAyudas(r.cambiados[0].def?.label ?? r.cambiados[0].etiqueta)}»` : `Corregir ${r.cambiados.length} campos del último cambio`,
        cuerpo: [...r.cambiados.map((c) => `- ${c.etiqueta}`), "", "Al aceptarla, el Guardián revisa la web y, si está bien, la publica."].join("\n"),
        archivos: r.archivos,
      }));
    const pinta = (c: CampoACorregir) => casilla(c, v?.[`v|${c.clave}`], r?.errores[c.clave]);
    // lo que ha visto el Guardián pero no es un campo que se escriba aquí (una foto muy grande, una página borrada…)
    const aparte = p.resultado.avisos.filter((a) => !frenados.some((c) => c.etiqueta === a.donde));
    const panel = html`<a class="boton" href="${panelDe(w.repo)}">Abrir el panel del cliente</a>`;
    const cuerpo = html`<h2>Corregir el cambio</h2>
      <p class="nota">Esto es lo que ha guardado el cliente. Cámbialo y el Guardián lo revisará otra vez antes de publicarlo.</p>
      ${v && r && !r.cambiados.length ? html`<p class="error">No has cambiado nada todavía.</p>` : ""}
      ${aparte.length ? html`<section class="bloque"><h3>Esto se arregla en el panel</h3><ul class="corregir-aparte">${aparte.map((a) => html`<li>${punto(a.grave ? "mal" : "aviso")}<span><strong>${a.donde}</strong>: ${a.que}. ${mayuscula(a.hacer)}.</span></li>`)}</ul>${panel}</section>` : ""}
      ${
        campos.length
          ? html`<form method="post" action="/web/${w.id}/corregir/${id}" data-espera="Preparando la corrección">${frenados.map(pinta)}
        ${otros.length ? html`<details class="plegado"${crudo(frenados.length ? "" : " open")}><summary>También cambió en ese momento (${otros.length})</summary>${otros.slice(0, 40).map(pinta)}</details>` : ""}
        <p class="barra-envio"><button class="boton boton-principal" type="submit">Guardar la corrección</button><a class="boton" href="${volver}">Volver al cambio</a></p></form>`
          : aparte.length ? "" : vacio("No queda nada por corregir", "Lo que guardó el cliente ya es igual que lo publicado.", [volver, "Volver al cambio"], "nada-pendiente")
      }`;
    return r && !r.archivos.size ? mal(cuerpo) : salida(cuerpo);
  } catch (err: any) {
    return mal(noSePudo("No se ha podido corregir", err, volver));
  }
}
