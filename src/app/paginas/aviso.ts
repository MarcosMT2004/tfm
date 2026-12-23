// Herramienta «Aviso con fechas»: un aviso que sale y se quita solo. Lo que hace, en poner-aviso.ts.
import { existsSync } from "node:fs";
import { leerVarios, listaDeArchivos } from "../contenido-web.js";
import { abrirPullRequest, leerArchivo } from "../github.js";
import { archivoMiniatura } from "../miniatura.js";
import { archivosDelAviso } from "../poner-aviso.js";
import { panelDe } from "../puesta-en-marcha.js";
import { fecha, html, type Html, punto } from "../vista.js";
import { elegirWeb, noSePudo, pantalla, propuestaLista, ramaNueva, sinWebs, webDe, webs } from "./comun.js";

/** ¿Se ve hoy el aviso? Las fechas del panel son «2026-08-01» y se comparan como textos. */
export function estadoDelAviso(a: { texto?: string; desde?: string; hasta?: string }, hoy: string): { tono: "bien" | "neutro" | "acento"; que: string } {
  if (!a.texto?.trim()) return { tono: "neutro", que: "No hay ningún aviso escrito" };
  if (a.desde && hoy < a.desde.slice(0, 10)) return { tono: "acento", que: `Saldrá solo el ${fecha(a.desde, false)}` };
  if (a.hasta && hoy > a.hasta.slice(0, 10)) return { tono: "neutro", que: `Se quitó solo el ${fecha(a.hasta, false)}` };
  return { tono: "bien", que: a.hasta ? `Se está viendo, hasta el ${fecha(a.hasta, false)}` : "Se está viendo (sin fecha de fin)" };
}

export async function paginaAviso(id?: string): Promise<string> {
  const w = webDe(id);
  let cuerpo = html``;
  if (w)
    try {
      const archivos = await listaDeArchivos(w.repo, "contenido");
      const puesto = archivos.find((a) => /(^|\/)aviso\.json$/.test(a.ruta) && archivos.some((b) => b.ruta === a.ruta.replace(/json$/, "js")));
      if (puesto) {
        const a = JSON.parse((await leerArchivo(w.repo, puesto.ruta, "contenido")) || "{}");
        const e = estadoDelAviso(a, new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Madrid" }));
        cuerpo = html`<section class="bloque"><h2>${punto(e.tono)} ${e.que}</h2>${a.texto ? html`<blockquote class="aviso-puesto">${a.texto}</blockquote>` : ""}<p>Lo escribe el cliente en su panel, en «Aviso con fechas»: el texto y, si quiere, desde y hasta qué día.</p><p><a class="boton" href="${panelDe(w.repo!)}">Abrir el panel</a></p></section>`;
      } else
        cuerpo = html`<div class="dos-columnas">
          <form class="formulario" method="post" action="/herramientas/aviso" data-espera="Preparando…">
            <input type="hidden" name="web" value="${w.id}">
            <div class="campo"><label for="color">Color del aviso</label><input type="color" id="color" name="color" value="#1f2937" data-muestra><div class="ayuda">El que pegue con la web. La letra sale blanca o negra, la que mejor se lea.</div></div>
            <div class="campo"><label for="ejemplo">Prueba un texto</label><input type="text" id="ejemplo" value="Cerrado por vacaciones del 1 al 15 de agosto" maxlength="160" data-texto-muestra><div class="ayuda">Solo para verlo aquí. El de verdad lo escribe el cliente en su panel.</div></div>
            <div><button class="boton boton-principal" type="submit">Poner el aviso en esta web</button></div>
          </form>
          <figure class="muestra-aviso" id="muestra">${existsSync(archivoMiniatura(w.id)) ? html`<img src="/web/${w.id}/portada.jpg" alt="Portada de ${w.nombre}">` : ""}<figcaption><span>Cerrado por vacaciones del 1 al 15 de agosto</span><b aria-hidden="true">×</b></figcaption></figure>
        </div>`;
    } catch (e) {
      cuerpo = noSePudo("No se ha podido leer la web", e, "/herramientas");
    }
  return pantalla("Aviso con fechas", "Un aviso que sale el día que toca y se quita solo. Sin cookies y sin servicios de fuera.", webs().length ? html`${elegirWeb("/herramientas/aviso", w)}${cuerpo}` : sinWebs());
}

export async function proponerAviso(v: Record<string, string>): Promise<string> {
  const w = webDe(v.web);
  if (!w) return paginaAviso();
  let cuerpo: Html;
  try {
    const color = /^#[0-9a-f]{6}$/i.test(v.color ?? "") ? v.color : "#1f2937";
    // va a «main» porque cambia el código de la web, no lo que escribe el cliente; el Guardián lo pasa a «contenido»
    const archivos = await listaDeArchivos(w.repo, "main", true);
    const panel = await leerArchivo(w.repo, ".pages.yml", "main", true);
    if (!panel) throw new Error("Esta web no tiene panel (.pages.yml).");
    const salida = JSON.parse((await leerArchivo(w.repo, ".guardian.json", "main", true)) ?? "{}").salida ?? ".";
    const r = await archivosDelAviso({ archivos, salida, panel, color, leer: (rutas) => leerVarios(w.repo, rutas, "main", true) });
    const url = await abrirPullRequest(w.repo, {
      rama: ramaNueva("aviso"),
      titulo: "Aviso con fechas en el panel",
      cuerpo: ["Añade al panel el apartado «Aviso con fechas»: el cliente escribe el texto y, si quiere, desde y hasta qué día. La web lo enseña solo esos días.", "", `Se carga desde: ${r.paginas.map((p) => `\`${p}\``).join(", ")}`, "", "Mientras no haya nada escrito, la web se ve igual que antes."].join("\n"),
      archivos: r.archivos,
    });
    cuerpo = propuestaLista(`Al aceptarla, el panel de ${w.nombre} tendrá el apartado «Aviso con fechas». Hasta que el cliente escriba algo, la web se ve igual.`, url);
  } catch (e) {
    cuerpo = noSePudo("No se ha podido poner el aviso", e, `/herramientas/aviso?web=${w.id}`);
  }
  return pantalla("Aviso con fechas", w.nombre, cuerpo);
}
