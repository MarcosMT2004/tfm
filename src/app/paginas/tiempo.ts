// Herramienta «Máquina del tiempo»: ver la web de un día y recuperar lo que se perdió. Lo que hace, en tiempo.ts.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { bajarContenido } from "../contenido-web.js";
import { abrirPullRequest, leerBinario, versionesDe } from "../github.js";
import { claveRecuperable, fotosQueFaltan, loQueHabia, meses, type Recuperable, recuperar } from "../tiempo.js";
import { bloque, crudo, cuantos, fecha, html, type Html, mayuscula } from "../vista.js";
import { ConRepo, DIBUJO_BIEN, elegirWeb, noSePudo, pantalla, propuestaLista, ramaNueva, sinWebs, webDe, webs } from "./comun.js";

const NOMBRE_MES = (mes: string) => mayuscula(new Date(`${mes}-15T12:00:00Z`).toLocaleDateString("es-ES", { month: "long", year: "numeric", timeZone: "UTC" }));

/** Las dos versiones bajadas a este ordenador y lo que había entonces y hoy no está igual. */
async function compararVersion(w: ConRepo, sha: string, fresco = false) {
  const [antes, ahora] = [await bajarContenido(w.repo, sha), await bajarContenido(w.repo, "contenido", fresco)];
  return { antes, ahora, cosas: loQueHabia(antes.carpeta, ahora.carpeta) };
}

const TIPOS_RECUPERABLES: [Recuperable["tipo"], string][] = [["borrado", "Se quitó de una lista"], ["pagina", "Páginas borradas"], ["cambiado", "Decía otra cosa"]];

export async function paginaTiempo(id?: string, sha?: string): Promise<string> {
  const w = webDe(id);
  let cuerpo = html``;
  if (w)
    try {
      const versiones = await versionesDe(w.repo);
      const v = versiones.find((x) => x.sha === sha);
      const calendario = html`<div class="calendario">${meses(versiones).slice(0, 6).map((m) => html`<section><h2>${NOMBRE_MES(m.mes)}</h2><div class="dias" style="--hueco:${m.hueco + 1}">${m.dias.map((d) =>
        d.sha
          ? html`<a href="/herramientas/tiempo?web=${w.id}&version=${d.sha}" class="con-${Math.min(3, d.cambios)}"${crudo(v && d.sha === v.sha ? ' aria-current="true"' : "")} aria-label="${d.dia} de ${NOMBRE_MES(m.mes).toLowerCase()}, ${cuantos(d.cambios, "cambio", "cambios")}">${d.dia}</a>`
          : html`<span>${d.dia}</span>`,
      )}</div></section>`)}</div>`;
      if (!v) cuerpo = html`<p class="nota">Los días en lima tienen cambios. Pulsa uno para ver cómo quedó la web al acabar ese día.</p>${calendario}`;
      else {
        const { cosas } = await compararVersion(w, v.sha);
        const cuando = fecha(v.fecha, false);
        cuerpo = html`
          <p><a class="boton" href="/herramientas/tiempo?web=${w.id}">Elegir otro día</a></p>
          ${
            cosas.length
              ? html`<form method="post" action="/herramientas/tiempo" data-espera="Preparando…"><input type="hidden" name="web" value="${w.id}"><input type="hidden" name="version" value="${v.sha}">
            <p class="cuantos">El <strong>${cuando}</strong> había ${cuantos(cosas.length, "cosa que hoy no está igual", "cosas que hoy no están igual")}. Marca lo que quieras recuperar; lo demás no se toca.</p>
            ${TIPOS_RECUPERABLES.map(([tipo, titulo]) => {
              const suyas = cosas.filter((c) => c.tipo === tipo);
              return suyas.length
                ? html`<section class="bloque encontrados recuperables"><h2>${titulo}</h2>${suyas.slice(0, 100).map((c) => html`<label><input type="checkbox" name="${claveRecuperable(c)}" value="si"><span><small>${c.etiqueta}</small><span class="recortado">${c.antes}</span>${tipo === "cambiado" ? html`<span class="recortado hoy">Hoy: ${c.ahora}</span>` : ""}</span></label>`)}${suyas.length > 100 ? html`<p class="nota">Y ${suyas.length - 100} más.</p>` : ""}</section>`
                : "";
            })}
            <p class="acciones-herramienta"><button class="boton boton-principal" type="submit">Recuperar lo marcado</button></p></form>`
              : bloque("bien", DIBUJO_BIEN, "No se ha perdido nada", `Todo lo que había el ${cuando} sigue igual hoy. Lo que haya de más se añadió después.`)
          }`;
      }
    } catch (e) {
      cuerpo = noSePudo("No se han podido leer las versiones", e, `/herramientas/tiempo?web=${w.id}`);
    }
  return pantalla("Máquina del tiempo", "Lo que ha escrito el cliente en su panel, tal como estaba cualquier día.", webs().length ? html`${elegirWeb("/herramientas/tiempo", w)}${cuerpo}` : sinWebs());
}

export async function proponerRecuperar(v: Record<string, string>): Promise<string> {
  const w = webDe(v.web);
  if (!w || !/^\w{6,40}$/.test(v.version ?? "")) return paginaTiempo(v.web);
  const volver = `/herramientas/tiempo?web=${w.id}&version=${v.version}`;
  let cuerpo: Html;
  try {
    const { antes, ahora, cosas } = await compararVersion(w, v.version, true);
    const elegidas = cosas.filter((c) => v[claveRecuperable(c)]);
    if (!elegidas.length) throw new Error("No has marcado nada, o el cliente lo ha vuelto a cambiar mientras tanto.");
    const archivos = new Map<string, Buffer>(recuperar(ahora.carpeta, antes.carpeta, elegidas).map((a) => [a, readFileSync(join(ahora.carpeta, a))]));
    for (const f of fotosQueFaltan(elegidas, antes.archivos.map((a) => a.ruta), ahora.archivos.map((a) => a.ruta))) archivos.set(f, await leerBinario(w.repo, antes.archivos.find((a) => a.ruta === f)!.sha));
    const cuando = fecha((await versionesDe(w.repo)).find((x) => x.sha === v.version)?.fecha, false);
    const url = await abrirPullRequest(w.repo, {
      rama: ramaNueva("recuperar"),
      base: "contenido",
      titulo: `Recuperar ${cuantos(elegidas.length, "cosa", "cosas")}${cuando ? ` del ${cuando}` : ""}`,
      cuerpo: ["Vuelve a poner esto, sin quitar nada de lo que se ha añadido después:", "", ...elegidas.slice(0, 100).map((c) => `- ${c.etiqueta}`), "", "Al aceptarla, el Guardián revisa la web y, si está bien, la publica."].join("\n"),
      archivos,
    });
    cuerpo = propuestaLista(`${mayuscula(cuantos(elegidas.length, "cosa recuperada", "cosas recuperadas"))} en ${w.nombre}. Al aceptarla, el Guardián revisa la web y la publica.`, url);
  } catch (e) {
    cuerpo = noSePudo("No se ha podido recuperar", e, volver);
  }
  return pantalla("Máquina del tiempo", w.nombre, cuerpo);
}
