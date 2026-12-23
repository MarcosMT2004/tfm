// Herramienta «Mudanza»: que no se pierda ninguna dirección al cambiar de web. Lo que hace, en src/mudanza/.
import { existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { sitio } from "../../examen/informe.js";
import { dondeSePublica } from "../../guardian/aviso-web.js";
import { conTildes, lineasDeRedireccion, type Mudanza } from "../../mudanza/mudanza.js";
import { listaDeArchivos } from "../contenido-web.js";
import { abrirPullRequest, leerArchivo } from "../github.js";
import { ICONOS_MENU } from "../iconos.js";
import { enCurso, lanzar, type Tarea } from "../tareas.js";
import { bloque, chip, crudo, cuantos, fecha, html, type Html, mayuscula } from "../vista.js";
import { DIBUJO_BIEN, hostDe, noSePudo, pantalla, propuestaLista, ramaNueva, TSX, webs } from "./comun.js";

const MUDANZAS = join("datos", "cache", "mudanzas");

const leerMudanza = (host: string): Mudanza | undefined => {
  const f = join(MUDANZAS, `${host}.json`);
  return /^[\w-]+(\.[\w-]+)+$/.test(host) && existsSync(f) ? JSON.parse(readFileSync(f, "utf-8")) : undefined;
};

export function paginaMudanza(error?: string, v: Record<string, string> = {}): string {
  const hechas = (existsSync(MUDANZAS) ? readdirSync(MUDANZAS) : []).flatMap((f) => leerMudanza(f.replace(/\.json$/, "")) ?? []);
  return pantalla(
    "Mudanza de web",
    "Al estrenar una web, las direcciones de la vieja dejan de existir y con ellas lo que ya había en Google y los enlaces que la gente guardó.",
    html`${error ? html`<p class="error" role="alert">${error}</p>` : ""}
      <form class="formulario" method="post" action="/herramientas/mudanza" data-espera="Empezando…">
        <div class="campo"><label for="vieja">Web vieja</label><input type="text" id="vieja" name="vieja" required placeholder="bar-pepe.com" value="${v.vieja ?? ""}" autocomplete="off" spellcheck="false" inputmode="url"></div>
        <label class="casilla"><input type="checkbox" name="archivo" value="si"${crudo(v.archivo ? " checked" : "")}><span>Ya no está publicada<small>Se usan las copias de archive.org, el archivo público de internet. Tarda más.</small></span></label>
        <div class="campo"><label for="nueva">Web nueva</label><input type="text" id="nueva" name="nueva" required placeholder="bar-pepe.pages.dev" value="${v.nueva ?? ""}" autocomplete="off" spellcheck="false" inputmode="url"><div class="ayuda">Vale una dirección de prueba: solo se mira qué páginas tiene.</div></div>
        <div><button class="boton boton-principal" type="submit">Comparar las dos</button></div>
      </form>
      ${hechas.length ? html`<h2>Mudanzas miradas</h2><ul class="propuestas">${hechas.map((m) => html`<li><div><strong>${hostDe(m.vieja)}</strong><p>${cuantos(m.casadas.length, "página", "páginas")} · ${fecha(m.fecha, false)}</p></div><a class="boton" href="/herramientas/mudanza/${hostDe(m.vieja)}">Ver</a></li>`)}</ul>` : ""}`,
  );
}

export function mudar(v: Record<string, string>): { tarea?: Tarea; error?: string } {
  const [vieja, nueva] = [hostDe(v.vieja ?? ""), hostDe(v.nueva ?? "")];
  if (!vieja || !nueva) return { error: "Escribe las dos direcciones, por ejemplo «bar-pepe.com» y «bar-pepe.pages.dev»." };
  if (vieja === nueva && !v.archivo) return { error: "Las dos direcciones son la misma. Si la nueva ya ha sustituido a la vieja, marca «Ya no está publicada»." };
  const id = `mudanza-${vieja.replace(/\./g, "-")}`;
  const ya = enCurso(id);
  if (ya) return { tarea: ya };
  mkdirSync(MUDANZAS, { recursive: true });
  const args = [TSX, "src/mudanza/mudanza.ts", "--vieja", v.vieja.trim(), "--nueva", v.nueva.trim(), "--salida", join(MUDANZAS, `${vieja}.json`), ...(v.archivo ? ["--archivo"] : [])];
  return { tarea: lanzar({ titulo: `Mudanza de ${vieja}`, webId: id, pasos: [{ titulo: "Comparar las dos webs", orden: process.execPath, args }], resultado: { url: `/herramientas/mudanza/${vieja}`, texto: "Ver las direcciones" } }) };
}

export function paginaMudanzaDe(host: string): string | undefined {
  const m = leerMudanza(host);
  if (!m) return undefined;
  const iguales = m.casadas.filter((c) => c.seguridad === "igual");
  const cambian = m.casadas.filter((c) => c.seguridad !== "igual");
  const orden = { ninguna: 0, dudoso: 1, seguro: 2, igual: 3 };
  const mirar = cambian.filter((c) => c.seguridad !== "seguro").length;
  const etiqueta = { ninguna: ["Sin pareja", "neutro"], dudoso: ["Mírala", "acento"], seguro: ["Segura", "bien"], igual: ["Igual", "bien"] } as const;
  return pantalla(
    `Mudanza de ${host}`,
    `A ${hostDe(m.nueva)}. Mirada el ${fecha(m.fecha)}${m.delArchivo ? ", con las copias de archive.org" : ""}.`,
    cambian.length
      ? html`${bloque("marca", ICONOS_MENU.herramientas, `${cuantos(cambian.length, "dirección se perdería", "direcciones se perderían")}`, mirar ? `${mayuscula(cuantos(cambian.length - mirar, "ya tiene", "ya tienen"))} su página nueva. ${mayuscula(cuantos(mirar, "necesita", "necesitan"))} que la mires tú.` : "Todas tienen ya su página nueva.", [[iguales.length, "siguen igual"]])}
      <form method="post" action="/herramientas/mudanza/${host}/archivo">
        <ul class="direcciones">${cambian.sort((a, b) => orden[a.seguridad] - orden[b.seguridad]).map((c, i) => html`<li><div><code>${conTildes(c.de)}</code><small>${c.titulo}</small></div><input type="hidden" name="de${i}" value="${c.de}"><select name="a${i}" aria-label="A dónde lleva ${conTildes(c.de)}"><option value="">No redirigir</option>${m.paginasNuevas.map((p) => html`<option value="${p}"${crudo(p === c.a ? " selected" : "")}>${p === "/" ? "La portada" : conTildes(p)}</option>`)}</select>${chipDe(etiqueta[c.seguridad])}</li>`)}</ul>
        <p class="nota">Las que se quedan sin redirigir darán «página no encontrada». Es lo correcto si ya no existe nada parecido.</p>
        <div class="formulario"><div class="campo"><label for="web">Ponerlo en</label><select id="web" name="web" required><option value="">Elige la web</option>${webs().map((w) => html`<option value="${w.id}"${crudo(hostDe(w.url ?? "") === hostDe(m.nueva) ? " selected" : "")}>${w.nombre}</option>`)}</select><div class="ayuda">Se escribe en el archivo «_redirects», que entienden Cloudflare y Netlify.</div></div>
        <p class="acciones-herramienta"><button class="boton boton-principal" type="submit" formaction="/herramientas/mudanza/${host}/proponer">Proponer en la web</button><button class="boton" type="submit" formnovalidate data-descarga="si">Descargar el archivo</button></p></div>
      </form>`
      : bloque("bien", DIBUJO_BIEN, "No se pierde nada", `Las ${iguales.length} direcciones de la web vieja existen también en la nueva.`),
  );
}

const chipDe = ([texto, tono]: readonly [string, "neutro" | "acento" | "bien"]) => chip(texto, tono);

const paresDe = (v: Record<string, string>) => Object.keys(v).filter((k) => /^de\d+$/.test(k)).map((k) => ({ de: v[k], a: v[`a${k.slice(2)}`] ?? "" })).filter((p) => p.a);

export const archivoMudanza = (v: Record<string, string>) => ({ datos: Buffer.from(lineasDeRedireccion(paresDe(v))), nombre: "_redirects" });

export async function proponerMudanza(host: string, v: Record<string, string>): Promise<string> {
  const w = webs().find((x) => x.id === v.web);
  const volver = `/herramientas/mudanza/${host}`;
  let cuerpo: Html;
  try {
    if (!w) throw new Error("Elige en qué web se ponen.");
    const rutas = (await listaDeArchivos(w.repo, "main", true)).map((a) => a.ruta);
    const salida = JSON.parse((await leerArchivo(w.repo, ".guardian.json", "main", true)) ?? "{}").salida ?? ".";
    const sitio = dondeSePublica(rutas, salida, undefined);
    if (!sitio) throw new Error("No se sabe en qué carpeta va «_redirects» en esta web (no hay «public» ni «static»). Descarga el archivo y ponlo a mano.");
    const archivo = sitio.carpeta ? `${sitio.carpeta}/_redirects` : "_redirects";
    const hay = (rutas.includes(archivo) ? await leerArchivo(w.repo, archivo, "main", true) : "") ?? "";
    const ya = new Set(hay.split("\n").map((l) => l.trim().split(/\s+/)[0]));
    const nuevas = lineasDeRedireccion(paresDe(v)).split("\n").filter((l) => l && !ya.has(l.split(" ")[0]));
    if (!nuevas.length) throw new Error("No hay ninguna dirección que añadir: o están todas en «No redirigir», o la web ya las tiene.");
    const url = await abrirPullRequest(w.repo, {
      rama: ramaNueva("mudanza"),
      titulo: `Redirigir las direcciones de ${host}`,
      cuerpo: [`Quien entre por una dirección de la web vieja llegará a su página nueva. ${cuantos(nuevas.length, "línea", "líneas")} en \`${archivo}\`.`, "", "Google tarda unas semanas en cambiar las direcciones; mientras, las viejas siguen llevando a la nueva."].join("\n"),
      archivos: new Map([[archivo, Buffer.from((hay && !hay.endsWith("\n") ? `${hay}\n` : hay) + nuevas.join("\n") + "\n")]]),
    });
    cuerpo = propuestaLista(`Las direcciones de ${host} llevarán a ${w.nombre} cuando la aceptes.`, url);
  } catch (e) {
    cuerpo = noSePudo("No se han podido proponer", e, volver);
  }
  return pantalla(`Mudanza de ${host}`, w?.nombre ?? "", cuerpo);
}
