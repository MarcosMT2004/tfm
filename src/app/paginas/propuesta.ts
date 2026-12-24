// Ver y aceptar una propuesta sin entrar en GitHub (24-12). Todo lo que prepara la app acaba aquí: se ve qué cambia,
// con el antes y el después, y se acepta con un botón. Decide siempre la persona: la app solo pulsa por ella el botón
// verde de GitHub. Si GitHub la está probando, se espera; si la prueba falla, no se puede aceptar desde aquí.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { cambioCorto, diferencias } from "../../guardian/cambios.js";
import { enClaro, estadoWeb } from "../estado.js";
import { aceptarPropuesta, archivosDePropuesta, descartarPropuesta, ErrorGitHub, leerArchivo, leerPropuesta, propuestasDeLaApp, type Propuesta } from "../github.js";
import { ICONO_ORDEN, ICONOS_MENU } from "../iconos.js";
import { leerWebs, type Web } from "../registro.js";
import { bloque, crudo, cuantos, cuando, fallo, html, type Html, inicial, markdown, pagina, punto, ruta, vacio, type Tono } from "../vista.js";
import { noSePudo, type ConRepo } from "./comun.js";
import { ficha } from "./ficha.js";

interface Cambios {
  textos: { campo: string; antes: string; despues: string }[];
  grupos: { que: string; archivos: string[] }[];
}

const DATOS = /\.(json|ya?ml|mdx?)$/;
const GRUPOS: [RegExp, string][] = [
  [/^\.guardian\//, "El programa del Guardián"],
  [/^\.github\//, "Los flujos de GitHub que lo ponen en marcha"],
  [/^\.pages\.yml$/, "El panel del cliente"],
  [/\.(jpe?g|png|webp|avif|gif|svg)$/i, "Fotos"],
  [/\.css$/, "Estilos de la web"],
];

/** Los archivos que toca, juntos por lo que son: 200 rutas seguidas no las lee nadie. */
export function agrupar(archivos: string[]): Cambios["grupos"] {
  const grupos = new Map<string, string[]>();
  for (const a of archivos) {
    const que = GRUPOS.find(([r]) => r.test(a))?.[1] ?? "Otros archivos de la web";
    grupos.set(que, [...(grupos.get(que) ?? []), a]);
  }
  return [...grupos].map(([que, archivos]) => ({ que, archivos }));
}

/** Qué cambia: los textos del panel, campo a campo, y los demás archivos por grupos. */
async function queCambia(repo: string, p: Propuesta): Promise<Cambios> {
  const archivos = await archivosDePropuesta(repo, p.numero);
  const datos = archivos.filter((a) => DATOS.test(a) && !a.startsWith(".")).slice(0, 20);
  const carpeta = mkdtempSync(join(tmpdir(), "propuesta-"));
  let textos: Cambios["textos"] = [];
  const contados = new Set<string>(); // los que ya se enseñan campo a campo; los demás salen por su nombre
  try {
    // se compara igual que el Guardián: las dos versiones en una carpeta temporal, con el panel de la propuesta
    if (datos.length)
      await Promise.all(
        [".pages.yml", ...datos].flatMap((a) =>
          ([["antes", p.destino], ["despues", p.sha]] as const).map(async ([lado, version]) => {
            const texto = await leerArchivo(repo, a, version, true);
            const sitio = join(carpeta, lado, a);
            mkdirSync(dirname(sitio), { recursive: true });
            if (texto !== undefined) writeFileSync(sitio, texto);
          }),
        ),
      );
    if (datos.length)
      textos = diferencias(join(carpeta, "antes"), join(carpeta, "despues"), ".pages.yml").cambios.map((c) => {
        contados.add(c.archivo);
        const [antes, despues] = cambioCorto(c.antes, c.despues);
        return { campo: c.etiqueta, antes, despues };
      });
  } catch {
    contados.clear(); // un archivo que no se entiende: se enseña su nombre
  } finally {
    rmSync(carpeta, { recursive: true, force: true });
  }
  return { textos, grupos: agrupar(archivos.filter((a) => !contados.has(a))) };
}

const COMO: Record<Propuesta["como"], [Tono, string]> = {
  lista: ["acento", "Lista para aceptar"],
  comprobando: ["neutro", "GitHub la está probando"],
  falla: ["mal", "No pasa la prueba"],
  choca: ["aviso", "Ya no encaja"],
  aceptada: ["bien", "Aceptada"],
  descartada: ["neutro", "Descartada"],
};

/** Qué pasa después de aceptarla, según a dónde va. */
const despues = (p: Pick<Propuesta, "destino">) =>
  p.destino === "contenido" ? "El Guardián revisa la web y, si está bien, la publica en unos minutos." : "La web se pone al día sola en unos minutos.";

/** El bloque de arriba y los botones, según cómo esté. */
export function cabezaPropuesta(w: Web, p: Propuesta): Html {
  const yo = `/web/${w.id}/propuesta/${p.numero}`;
  const enGitHub = html`<a class="boton" href="${p.url}">Ver en GitHub</a>`;
  const descartar = html`<form method="post" action="${yo}/descartar" data-espera="Descartando la propuesta"><button class="boton" type="submit">Descartar</button></form>`;
  const aceptar = (texto: string, principal: boolean) =>
    html`<form method="post" action="${yo}/aceptar" data-espera="Aceptando la propuesta"><input type="hidden" name="sha" value="${p.sha}"><button class="boton${principal ? " boton-principal" : ""}" type="submit">${texto}</button></form>`;
  const [tono, titulo, texto, botones] = (
    {
      lista: ["marca", p.titulo, `Mira lo que cambia y, si está bien, acéptala. ${despues(p)}`, html`${aceptar("Aceptar", true)}${descartar}${enGitHub}`],
      comprobando: ["marca", p.titulo, "GitHub la está probando con la web de verdad. Suele tardar unos 5 minutos; esta pantalla se pone al día sola.", html`${aceptar("Aceptar sin esperar", false)}${descartar}${enGitHub}`],
      falla: ["mal", "No pasa la prueba de GitHub", "Si la aceptaras, algo de la web podría romperse. Mira en GitHub qué ha fallado.", html`<a class="boton boton-principal" href="${p.url}">Ver qué falla</a>${descartar}`],
      choca: ["aviso", "La web ha cambiado y esta propuesta ya no encaja", "Descártala y vuelve a prepararla: saldrá con lo que hay ahora.", html`${descartar}${enGitHub}`],
      aceptada: ["bien", "Aceptada", despues(p), html`${p.rama === "guardian-instalar" ? html`<a class="boton boton-principal" href="/web/${w.id}/instalar">Seguir con el paso que falta</a>` : p.destino === "contenido" ? html`<a class="boton boton-principal" href="/web/${w.id}/historial?ver=todo">Ver cómo lo revisa</a>` : ""}<a class="boton${p.destino === "contenido" || p.rama === "guardian-instalar" ? "" : " boton-principal"}" href="/web/${w.id}">Volver a la web</a><a class="boton" href="/propuestas">Más propuestas</a>`],
      descartada: ["bien", "Descartada", "La web no ha cambiado.", html`<a class="boton boton-principal" href="/web/${w.id}">Volver a la web</a>`],
    } satisfies Record<Propuesta["como"], [string, string, string, Html]>
  )[p.como] as ["marca" | "mal" | "aviso" | "bien", string, string, Html];
  return html`<div class="${p.como === "aceptada" ? "recien-aceptada" : ""}">${bloque(tono, tono === "bien" ? ICONO_ORDEN : ICONOS_MENU.pendiente, titulo, texto)}</div><div class="acciones acciones-propuesta"${crudo(p.como === "comprobando" ? ' data-al-dia="15"' : "")}>${botones}</div>`;
}

const pintarCambios = (c: Cambios): Html => html`
  ${c.textos.length ? html`<h2>Qué cambia</h2><dl class="que-vuelve">${c.textos.slice(0, 30).map((t) => html`<div><dt>${ruta(t.campo)}</dt><dd><span class="antes">${t.antes}</span><span class="nota">pasa a</span><strong>${t.despues}</strong></dd></div>`)}</dl>${c.textos.length > 30 ? html`<p class="nota">Y ${c.textos.length - 30} más.</p>` : ""}` : ""}
  ${c.grupos.length ? html`<details class="plegado"><summary>${c.textos.length ? "Otros archivos que toca" : "Archivos que toca"} <span class="nota">${c.grupos.reduce((n, g) => n + g.archivos.length, 0)}</span></summary><ul class="grupos-propuesta">${c.grupos.map((g) => html`<li><details><summary>${g.que} <span class="nota">${cuantos(g.archivos.length, "archivo", "archivos")}</span></summary><ul>${g.archivos.map((a) => html`<li><code>${a}</code></li>`)}</ul></details></li>`)}</ul></details>` : ""}`;

export async function paginaPropuesta(w: Web, numero: number, hecho?: () => Promise<Propuesta>): Promise<{ html: string; estado?: number } | undefined> {
  if (!w.repo) return undefined;
  const titulo = `Propuesta · ${w.nombre}`;
  try {
    const p = hecho ? await hecho() : await leerPropuesta(w.repo, numero);
    const cambios = ["aceptada", "descartada"].includes(p.como) ? undefined : await queCambia(w.repo, p);
    // lo que explica la propuesta, sin lo que solo tiene sentido dentro de GitHub
    const texto = p.cuerpo.replace(/^(Propuesta hecha desde la app del Guardián\.|Al aceptarla, el Guardián revisa la web.*)$/gm, "").trim();
    return { html: ficha(await estadoWeb(w, false), undefined, html`${cabezaPropuesta(w, p)}${cambios ? html`${texto && !cambios.textos.length ? html`<section class="texto-propuesta">${markdown(texto)}</section>` : ""}${pintarCambios(cambios)}` : ""}`, titulo) };
  } catch (e: any) {
    const volver = `/web/${w.id}/propuesta/${numero}`;
    const cuerpo = e instanceof ErrorGitHub && e.estado === 404 && !e.alEscribir ? fallo("No se encuentra esa propuesta", "Puede que se haya borrado, o que la clave no vea este repositorio.", ["/propuestas", "Ver las que hay"]) : noSePudo("No se ha podido", e, hecho ? volver : "/propuestas");
    return { estado: 400, html: ficha(await estadoWeb(w, false), undefined, cuerpo, titulo) };
  }
}

const webs = () => leerWebs().filter((w): w is ConRepo => !!w.repo && w.tipo !== "ajena");

/** Todas las propuestas que esperan, de todas las webs, con cómo está cada una. */
async function todas(): Promise<{ w: ConRepo; p: Propuesta }[]> {
  const listas = await Promise.all(webs().map(async (w) => (await propuestasDeLaApp(w.repo).catch(() => [])).map((x) => ({ w, n: x.numero }))));
  const leidas = await Promise.all(listas.flat().map(({ w, n }) => leerPropuesta(w.repo, n).then((p) => ({ w, p }), () => undefined)));
  return leidas.filter((x): x is { w: ConRepo; p: Propuesta } => !!x && !["aceptada", "descartada"].includes(x.p.como)).sort((a, b) => b.p.fecha.localeCompare(a.p.fecha));
}

export async function paginaPropuestas(resultado: { bien: string[]; mal: string[] } = { bien: [], mal: [] }): Promise<string> {
  const ps = await todas();
  const listas = ps.filter(({ p }) => p.como === "lista");
  const cabeza = listas.length
    ? bloque("marca", ICONOS_MENU.pendiente, cuantos(listas.length, "propuesta lista", "propuestas listas"), "Abre la que quieras ver con calma, o acepta varias a la vez.")
    : bloque("marca", ICONOS_MENU.pendiente, ps.length === 1 ? "Aún no se puede aceptar" : "Aún no se pueden aceptar", "Debajo pone por qué. Si GitHub la está probando, suele tardar unos 5 minutos.");
  return pagina({
    titulo: "Propuestas",
    seccion: "pendiente",
    cuerpo: html`<div class="banda"><div class="migas"><a href="/pendiente">Pendiente</a> / Propuestas</div><div class="encabezado"><div><h1>Propuestas</h1><p class="subtitulo">Lo que ha preparado la app y espera a que lo aceptes. Hasta entonces, tus webs no cambian.</p></div></div></div>
      ${resultado.bien.length ? html`<div class="recien-aceptada">${bloque("bien", ICONO_ORDEN, cuantos(resultado.bien.length, "propuesta aceptada", "propuestas aceptadas"), `${resultado.bien.join(", ")}. Las webs se ponen al día solas en unos minutos.`)}</div>` : ""}
      ${resultado.mal.length ? fallo("Alguna no se ha podido aceptar", resultado.mal.join(" ")) : ""}
      ${!ps.length ? (resultado.bien.length ? "" : vacio("No hay ninguna propuesta esperando", "Cuando prepares algo con la app (reglas, una versión nueva, un cambio en varias webs), saldrá aquí para aceptarlo.", ["/pendiente", "Volver a Pendiente"], "nada-pendiente")) : html`${resultado.bien.length ? "" : cabeza}
      <form method="post" action="/propuestas/aceptar" data-espera="Aceptando las propuestas"${crudo(ps.some(({ p }) => p.como === "comprobando") ? ' data-al-dia="20"' : "")}>
        <ul class="tareas lista-propuestas">${ps.map(({ w, p }) => {
          const se = p.como === "lista", id = `${w.id}/${p.numero}`;
          return html`<li class="tarea"><label class="marca-propuesta"><input type="checkbox" name="${id}" value="${p.sha}"${crudo(se ? " checked" : " disabled")}><span class="solo-lector">Aceptar «${p.titulo}» de ${w.nombre}</span></label>
            <div class="tarea-texto"><p class="tarea-de">${inicial(w.nombre)}${w.nombre} · ${cuando(p.fecha)}</p><h3>${p.titulo}</h3><p class="tarea-hacer">${punto(COMO[p.como][0])}${COMO[p.como][1]}</p></div>
            <a class="boton" href="/web/${w.id}/propuesta/${p.numero}">Ver qué cambia<span class="solo-lector">: ${p.titulo}, ${w.nombre}</span></a></li>`;
        })}</ul>
        ${listas.length ? html`<p class="barra-envio"><button class="boton boton-principal" type="submit">${listas.length === 1 ? "Aceptar la marcada" : "Aceptar las marcadas"}</button></p>` : ""}
      </form>`}`,
  });
}

/** Acepta las marcadas, de una en una: si una falla, las demás siguen. */
export async function aceptarVarias(v: Record<string, string>): Promise<string> {
  const bien: string[] = [], mal: string[] = [];
  for (const [clave, sha] of Object.entries(v)) {
    const [web, n] = clave.split("/");
    const w = webs().find((x) => x.id === web);
    if (!w || !/^\d+$/.test(n ?? "")) continue;
    try {
      const p = await aceptarPropuesta(w.repo, Number(n), sha);
      bien.push(`«${p.titulo}» en ${w.nombre}`);
    } catch (e) {
      mal.push(`${w.nombre}: ${enClaro(e, w.repo)}`.replace(/([^.])$/, "$1."));
    }
  }
  return paginaPropuestas({ bien, mal });
}

export const aceptarUna = (w: Web, n: number, sha: string) => paginaPropuesta(w, n, () => aceptarPropuesta(w.repo!, n, sha));
export const descartarUna = (w: Web, n: number) => paginaPropuesta(w, n, () => descartarPropuesta(w.repo!, n));
