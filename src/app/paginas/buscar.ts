// Herramienta «Buscar y cambiar»: un texto en todas las webs a la vez. Lo que hace, en ../buscar.ts.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { escribirDatos, leerDatos } from "../../cliente-torpe/datos.js";
import { archivosDelPanel, textosDelPanel } from "../../guardian/cambios.js";
import { buscarEnTextos, cambiarTexto, defDe, porQueNoCabe, type TextoDelPanel, trozos } from "../buscar.js";
import { bajarContenido } from "../contenido-web.js";
import { enClaro } from "../estado.js";
import { abrirPullRequest } from "../github.js";
import { enlacePropuesta, crudo, cuantos, fallo, html, type Html, punto, vacio } from "../vista.js";
import { ConRepo, pantalla, ramaNueva, sinWebs, webs } from "./comun.js";

/** Todos los textos del panel de una web, tal como están en «contenido». Las rutas de las fotos no: cambiarlas las rompe. */
export async function textosDe(w: ConRepo, fresco = false) {
  const c = await bajarContenido(w.repo, "contenido", fresco);
  const archivos = archivosDelPanel(c.carpeta, ".pages.yml").filter((a) => existsSync(join(c.carpeta, a.archivo)));
  const textos = (textosDelPanel(c.carpeta, archivos) as TextoDelPanel[]).map((t) => ({ ...t, def: defDe(archivos.find((a) => a.archivo === t.archivo)?.campos ?? [], t.ruta) }));
  return { carpeta: c.carpeta, textos: textos.filter((t) => t.def?.type !== "image" && t.def?.type !== "file") };
}

const claveDe = (t: TextoDelPanel) => `${t.archivo}|${JSON.stringify(t.ruta)}`;

/** «Ficha (opcional; por ejemplo…)» → «Ficha»: para saber dónde está basta el nombre. El «(nº 2)» se queda. */
const sinAyudas = (etiqueta: string) => etiqueta.replace(/\s*\((?!nº )[^()]*(\([^()]*\)[^()]*)*\)/g, "");

/** ¿Está dentro de una dirección? Cambiar «2025» ahí deja un enlace que no lleva a ningún sitio. */
const esEnlace = (t: string) => /^(https?:\/\/|www\.|\/|mailto:|#)\S*$/i.test(t.trim());

export async function paginaBuscar(v: Record<string, string>): Promise<string> {
  const q = (v.q ?? "").trim().slice(0, 200);
  const nuevo = (v.nuevo ?? "").slice(0, 500);
  const enteras = v.enteras === "si";
  let resultado = html``;
  let hayAlgo = false;
  if (q.length > 1) {
    const todas = await Promise.all(
      webs().map(async (w) => {
        try {
          return { w, hay: buscarEnTextos((await textosDe(w)).textos, q, enteras) };
        } catch (e: any) {
          return { w, hay: [], error: enClaro(e, w.repo) };
        }
      }),
    );
    const total = todas.reduce((s, x) => s + x.hay.length, 0);
    const conAlgo = todas.filter((x) => x.hay.length);
    const sinLeer = todas.filter((x) => x.error);
    const cambia = !!nuevo.trim();
    hayAlgo = total > 0;
    resultado = html`
      ${sinLeer.length ? html`<p class="nota">${punto("aviso")} No se ha podido mirar en ${sinLeer.map((x) => x.w.nombre).join(" ni en ")}. ${sinLeer[0].error}.</p>` : ""}
      ${
        !total
          ? sinLeer.length === todas.length ? "" : vacio(`«${q}» no sale en ${sinLeer.length ? "las webs que se han podido mirar" : "ninguna web"}`, enteras ? "Prueba a quitar «Solo palabras enteras». Se busca en lo que se escribe desde el panel, sin fijarse en tildes ni mayúsculas." : "Se busca en lo que se escribe desde el panel, sin fijarse en tildes ni mayúsculas. El código de las webs no se mira.")
          : html`<form method="post" action="/herramientas/buscar" data-espera="Proponiendo…" id="cambiar">
        <input type="hidden" name="q" value="${q}"><input type="hidden" name="nuevo" value="${nuevo}"><input type="hidden" name="enteras" value="${enteras ? "si" : ""}">
        <p class="cuantos"><strong>${cuantos(total, "texto", "textos")}</strong> en ${cuantos(conAlgo.length, "web", "webs")}</p>
        ${conAlgo.map(({ w, hay }) => html`<section class="bloque encontrados"><div class="titulo-con-boton"><h2>${w.nombre}</h2>${hay.length > 1 ? html`<button type="button" class="boton boton-chico" data-marcar>Quitar la marca a todos</button>` : ""}</div>${hay.slice(0, 200).map((t) => {
          const pega = cambia ? porQueNoCabe(cambiarTexto(t.valor, q, nuevo, enteras), t.def) : undefined;
          const enlace = esEnlace(t.valor);
          const donde = trozos(t.valor, q, nuevo, enteras);
          return html`<label${pega ? html` class="no-cabe"` : ""}><input type="checkbox" name="${w.id}|${claveDe(t)}" value="si"${crudo(pega ? " disabled" : enlace ? "" : " checked")}><span><small>${sinAyudas(t.etiqueta)}${t.veces > 1 ? ` · ${t.veces} veces` : ""}${enlace ? " · es un enlace: si lo cambias, comprueba que lleva a algún sitio" : ""}</small>${donde.slice(0, 5).map((p) => html`<span class="trozo">${p.antes}${cambia ? html`<del>${p.encontrado}</del><ins>${p.nuevo}</ins>` : html`<mark>${p.encontrado}</mark>`}${p.despues}</span>`)}${pega ? html`<strong class="pega">No se puede: ${pega}.</strong>` : ""}</span></label>`;
        })}${hay.length > 200 ? html`<p class="nota">Y ${hay.length - 200} más: busca algo más concreto.</p>` : ""}</section>`)}
      </form>`
      }`;
  }
  return pantalla(
    "Buscar y cambiar",
    "En los textos que se escriben desde el panel, en todas tus webs a la vez.",
    webs().length
      ? html`<form class="buscar-cambiar${hayAlgo ? " con-resultado" : ""}" method="get" action="/herramientas/buscar" role="search" data-buscar>
          <div class="campo"><label for="q">Buscar</label><input type="search" id="q" name="q" value="${q}" required minlength="2" placeholder="Un teléfono, un año, un nombre…" autocomplete="off"></div>
          <div class="campo"><label for="nuevo">Cambiar por</label><input type="text" id="nuevo" name="nuevo" value="${nuevo}" maxlength="500" autocomplete="off" placeholder="Vacío, solo busca"></div>
          <div class="acciones"><button class="boton${hayAlgo ? "" : " boton-principal"}" type="submit">Buscar</button>${hayAlgo ? html`<button class="boton boton-principal" type="submit" form="cambiar"${crudo(nuevo.trim() ? "" : " disabled")}>Proponer el cambio</button>` : ""}</div>
          <label class="casilla"><input type="checkbox" name="enteras" value="si"${crudo(enteras ? " checked" : "")}><span>Solo palabras enteras</span></label>
        </form><div id="resultado" aria-live="polite">${resultado}</div>`
      : sinWebs(),
  );
}

/** Pone un valor en un sitio de los datos («servicios», 2, «nombre»). */
export function ponerValor(datos: any, ruta: (string | number)[], valor: unknown) {
  let o = datos;
  for (const k of ruta.slice(0, -1)) o = o[k];
  o[ruta[ruta.length - 1]] = valor;
}

export async function proponerCambio(v: Record<string, string>): Promise<string | { redirigir: string }> {
  const { q = "", nuevo = "" } = v;
  const enteras = v.enteras === "si";
  const volver = `/herramientas/buscar?${new URLSearchParams({ q, nuevo, ...(enteras ? { enteras: "si" } : {}) })}`;
  const hechas: Html[] = [];
  const propuestas: string[] = [];
  for (const w of webs()) {
    const elegidos = new Set(Object.keys(v).filter((k) => k.startsWith(`${w.id}|`)).map((k) => k.slice(w.id.length + 1)));
    if (!elegidos.size || !q.trim() || !nuevo.trim()) continue;
    try {
      const { carpeta, textos } = await textosDe(w, true);
      const cambios = buscarEnTextos(textos, q, enteras).filter((t) => elegidos.has(claveDe(t)) && !porQueNoCabe(cambiarTexto(t.valor, q, nuevo, enteras), t.def));
      if (!cambios.length) throw new Error("Esos textos han cambiado mientras tanto. Vuelve a buscar.");
      const archivos = new Map<string, Buffer>();
      for (const archivo of new Set(cambios.map((t) => t.archivo))) {
        const suyos = cambios.filter((t) => t.archivo === archivo);
        const datos = leerDatos(join(carpeta, archivo), suyos[0].formato);
        for (const t of suyos) ponerValor(datos, t.ruta, cambiarTexto(t.valor, q, nuevo, enteras));
        escribirDatos(join(carpeta, archivo), suyos[0].formato, datos);
        archivos.set(archivo, readFileSync(join(carpeta, archivo)));
      }
      const url = await abrirPullRequest(w.repo, {
        rama: ramaNueva("buscar"),
        base: "contenido",
        titulo: `Cambiar «${q.slice(0, 40)}» por «${nuevo.slice(0, 40)}»`,
        cuerpo: [`En ${cuantos(cambios.length, "texto", "textos")}:`, "", ...cambios.slice(0, 100).map((t) => `- ${t.etiqueta}`), "", "Al aceptarla, el Guardián revisa la web y, si está bien, la publica."].join("\n"),
        archivos,
      });
      hechas.push(html`<li>${punto("bien")}<div><strong>${w.nombre}</strong><p>${cuantos(cambios.length, "texto cambiado", "textos cambiados")}</p></div><a class="boton" href="${enlacePropuesta(w.id, url)}">Ver qué cambia</a></li>`);
      propuestas.push(enlacePropuesta(w.id, url));
    } catch (e: any) {
      hechas.push(html`<li>${punto("mal")}<div><strong>${w.nombre}</strong><p>${enClaro(e, w.repo)}</p></div><a class="boton" href="${volver}">Volver</a></li>`);
    }
  }
  if (propuestas.length === 1 && hechas.length === 1) return { redirigir: propuestas[0] };
  return pantalla(
    "Buscar y cambiar",
    `«${q}» por «${nuevo}»`,
    hechas.length ? html`<ul class="propuestas">${hechas}</ul>${propuestas.length ? html`<p class="acciones"><a class="boton boton-principal" href="/propuestas">Aceptarlas</a> <span class="nota">Cada web tiene su propuesta. Al aceptarla, el Guardián la revisa antes de publicar.</span></p>` : ""}` : fallo("No se ha cambiado nada", "Marca algún texto y escribe por qué se cambia.", [volver, "Volver"]),
  );
}
