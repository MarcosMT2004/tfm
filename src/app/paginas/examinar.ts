// Herramienta «Examinar una web»: la nota de cualquier web y la comparación con otras. Lo que hace, en src/examen/.
import { existsSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { compararWebs, type ExamenGuardado, htmlDeLaComparacion } from "../../examen/comparar.js";
import { sitio } from "../../examen/informe.js";
import { AREAS, conTope, veredicto } from "../../examen/puntuar.js";
import { ICONOS_MENU } from "../iconos.js";
import { pdfDelInforme } from "../informe-pdf.js";
import { enCurso, lanzar, type Tarea } from "../tareas.js";
import { bloque, cuantos, fecha, html, mayuscula, punto } from "../vista.js";
import { hostDe, pantalla, TSX } from "./comun.js";
import { campoFirma, firma, guardarFirma } from "./firma.js";

export const EXAMENES = process.env.EXAMENES ?? join("resultados", "examenes");

export const carpetaExamen = (host: string) => join(EXAMENES, host);

export const leerExamen = (host: string): ExamenGuardado | undefined => {
  const f = join(carpetaExamen(host), "examen.json");
  return /^[\w.-]+$/.test(host) && !host.includes("..") && existsSync(f) ? conNotaDeHoy(JSON.parse(readFileSync(f, "utf-8"))) : undefined;
};

/** Los exámenes guardados antes de la ronda 15 no tenían el tope de la nota. */
const conNotaDeHoy = (e: ExamenGuardado): ExamenGuardado => ({ ...e, nota: conTope(e.nota, e.hallazgos) });

export function quitarExamen(host: string) {
  if (leerExamen(host)) rmSync(carpetaExamen(host), { recursive: true });
}

export const archivoExamen = (host: string, cual: "examen.pdf" | "movil.jpg") => (leerExamen(host) && existsSync(join(carpetaExamen(host), cual)) ? readFileSync(join(carpetaExamen(host), cual)) : undefined);

export function paginaExaminar(error?: string, v: Record<string, string> = {}): string {
  const hechos = (existsSync(EXAMENES) ? readdirSync(EXAMENES) : [])
    .flatMap((host) => {
      const e = leerExamen(host);
      return e ? [{ host, e }] : [];
    })
    .sort((a, b) => b.e.fecha.localeCompare(a.e.fecha));
  return pantalla(
    "Examinar una web",
    "Cómo está la web de cualquiera, solo con su dirección. Se mira como un visitante más: no se toca nada ni se envían formularios.",
    html`${error ? html`<p class="error" role="alert">${error}</p>` : ""}
      <form class="formulario" method="post" action="/herramientas/examen" data-espera="Empezando…">
        <div class="campo"><label for="url">Dirección de la web</label><input type="text" id="url" name="url" required placeholder="ejemplo.es" value="${v.url ?? ""}" autocomplete="off" spellcheck="false" inputmode="url"></div>
        <div class="campo"><label for="rivales">Compararla con <span class="opcional">(opcional)</span></label><input type="text" id="rivales" name="rivales" placeholder="otro-bar.es, bar-de-al-lado.com" value="${v.rivales ?? ""}" autocomplete="off" spellcheck="false"><div class="ayuda">Hasta tres webs de la competencia, separadas por comas.</div></div>
        ${campoFirma("Quién firma el PDF", { ...firma(), ...v })}
        <div><button class="boton boton-principal" type="submit">Examinar</button></div>
      </form>
      ${
        hechos.length
          ? html`<form method="get" action="/herramientas/comparar"><div class="cabeza-lista"><h2>Webs examinadas</h2>${hechos.length > 1 ? html`<button class="boton" type="submit">Comparar las marcadas</button>` : ""}</div><ul class="examinadas">${hechos.map(({ host, e }) => {
              const t = veredicto(e.nota);
              return html`<li>${hechos.length > 1 ? html`<input type="checkbox" name="web" value="${host}" aria-label="Comparar ${host}">` : ""}<a href="/herramientas/examen/${host}"><b class="nota-${t.tono}">${e.nota}</b><span><strong>${host}</strong><small>${t.texto} · ${fecha(e.fecha, false)}</small></span></a></li>`;
            })}</ul></form>`
          : ""
      }`,
  );
}

export function examinar(v: Record<string, string>): { tarea?: Tarea; error?: string } {
  const host = hostDe(v.url ?? "");
  if (!host) return { error: "Eso no parece una dirección de internet. Escribe algo como «ejemplo.es»." };
  const escritas = (v.rivales ?? "").split(/[\s,;]+/).filter(Boolean);
  const rivales = escritas.map(hostDe);
  if (rivales.includes(undefined)) return { error: `«${escritas[rivales.indexOf(undefined)]}» no parece una dirección de internet.` };
  if (escritas.length > 3) return { error: "Se puede comparar con tres webs como mucho." };
  guardarFirma(v);
  const id = `examen-${host.replace(/\./g, "-")}`;
  const ya = enCurso(id);
  if (ya) return { tarea: ya };
  const marca = [...(v.marca?.trim() ? ["--marca", v.marca.trim()] : []), ...(/^#[0-9a-f]{6}$/i.test(v.color ?? "") ? ["--color", v.color] : [])];
  const args = [TSX, "src/examen/main.ts", "--url", v.url.trim(), "--carpeta", carpetaExamen(host), ...marca];
  const otras = [...new Set(rivales as string[])].filter((r) => r !== host);
  const escrita = (r: string) => escritas[rivales.indexOf(r)]; // tal cual: hay webs que solo abren con «www»
  if (otras.length)
    return {
      tarea: lanzar({
        titulo: `Comparar ${host} con ${cuantos(otras.length, "web", "webs")}`,
        webId: id,
        pasos: [{ titulo: host, orden: process.execPath, args }, ...otras.map((r) => ({ titulo: r, orden: process.execPath, args: [TSX, "src/examen/main.ts", "--url", escrita(r), "--carpeta", carpetaExamen(r), ...marca], codigosBien: [1] }))],
        resultado: { url: `/herramientas/comparar?${[host, ...otras].map((h) => `web=${h}`).join("&")}`, texto: "Ver la comparación" },
      }),
    };
  return { tarea: lanzar({ titulo: `Examinar ${host}`, webId: id, pasos: [{ titulo: "Visitar la web", orden: process.execPath, args }], resultado: { url: `/herramientas/examen/${host}`, texto: "Ver el examen" } }) };
}

const PESOS = { importante: ["Importante", "mal"], medio: ["Conviene", "aviso"], detalle: ["Detalles", "neutro"] } as const;

export function paginaExamen(host: string): string | undefined {
  const e = leerExamen(host);
  if (!e) return undefined;
  const t = veredicto(e.nota);
  const antes = e.historial?.[0]; // la primera vez que se miró: así se ve lo que se ha ganado
  return pantalla(
    host,
    `Examinada el ${fecha(e.fecha)}. ${mayuscula(cuantos(e.paginas, "página mirada", "páginas miradas"))}.`,
    html`<section class="examen-cabeza examen-${t.tono}">
        <div><b class="examen-nota">${e.nota}</b><h2>${t.texto}</h2><p>${e.hallazgos.length ? cuantos(e.hallazgos.length, "cosa que mejorar", "cosas que mejorar") : "Nada que mejorar"} · sobre 100</p>${antes ? html`<p class="examen-antes"><strong>${antes.nota}</strong> el ${fecha(antes.fecha, false)}${e.nota > antes.nota ? `: ha subido ${e.nota - antes.nota}` : e.nota < antes.nota ? `: ha bajado ${antes.nota - e.nota}` : ": sigue igual"}</p>` : ""}
        <p class="acciones-herramienta"><a class="boton boton-oscuro" href="/herramientas/examen/${host}/examen.pdf" download>Descargar el PDF</a>${e.hallazgos.length ? html` <a class="boton boton-contorno" href="/herramientas/presupuesto/${host}">Hacer un presupuesto</a>` : ""}${existsSync(join(carpetaExamen(host), "antes.json")) ? html` <a class="boton boton-contorno" href="/herramientas/examen/${host}/antes">Antes y después</a>` : ""}</p></div>
        ${archivoExamen(host, "movil.jpg") ? html`<img src="/herramientas/examen/${host}/movil.jpg" alt="${host} vista en un móvil" width="390" height="844">` : ""}
      </section>
      <ul class="areas">${e.areas.map((a) => html`<li class="area-${a.nota >= 80 ? "bien" : a.nota >= 50 ? "aviso" : "mal"}"><span>${a.nombre}</span><b>${antes && antes.areas.find((x) => x.nombre === a.nombre)?.nota !== a.nota ? html`<small>${antes.areas.find((x) => x.nombre === a.nombre)?.nota} → </small>` : ""}${a.nota}</b><i style="--v:${a.nota}%"></i></li>`)}</ul>
      <div class="hallazgos-columnas">${(["importante", "medio", "detalle"] as const).map((p) => {
        const de = e.hallazgos.filter((h) => h.peso === p);
        return de.length ? html`<section class="bloque hallazgos"><h2>${punto(PESOS[p][1])} ${PESOS[p][0]}</h2>${de.map((h) => html`<div><h3>${mayuscula(h.que)}</h3><p>${mayuscula(h.porque)}. <strong>Arreglo:</strong> ${h.arreglo}.</p>${h.donde.length ? html`<small>${h.donde.slice(0, 5).map(sitio).join(" · ")}</small>` : ""}</div>`)}</section>` : "";
      })}
      ${e.bien.length ? html`<section class="bloque"><h2>${punto("bien")} Lo que ya está bien</h2><ul class="corregir">${e.bien.map((b) => html`<li>${b}</li>`)}</ul></section>` : ""}</div>
      <p class="nota">Cada apartado (${Object.values(AREAS).join(", ").toLowerCase().replace("google", "Google")}) empieza en 100 y baja 35 puntos por cada cosa importante, 15 por cada una que conviene y 6 por cada detalle. La nota es la media; con algo importante sin arreglar no pasa de 80; con dos cosas, de 65, y con tres, de 50. No es una nota de Google ni una revisión legal.</p>
      ${existsSync(join(carpetaExamen(host), "antes.json")) ? "" : html`<p class="nota">Cuando la arregles, examínala otra vez: sale una hoja con el <a href="/herramientas/examen/${host}/antes">antes y después</a> para el cliente.</p>`}
      <div class="acciones-herramienta otra-vez"><form method="post" action="/herramientas/examen" data-espera="Empezando"><input type="hidden" name="url" value="${e.url}"><button class="boton" type="submit">Examinarla otra vez</button></form><details><summary>Quitarla de la lista</summary><form method="post" action="/herramientas/examen/${host}/quitar"><p class="nota">Se borra su examen y sus notas de antes de este ordenador. La web no se toca.</p><button class="boton boton-peligro" type="submit">Quitarla</button></form></details></div>`,
  );
}

const paraComparar = (hosts: string[]) => [...new Set(hosts)].slice(0, 4).flatMap((h) => leerExamen(h) ?? []);

export function paginaComparar(hosts: string[]): string {
  const es = paraComparar(hosts);
  if (es.length < 2) return pantalla("Comparar webs", "", html`${bloque("marca", ICONOS_MENU.herramientas, "Faltan webs", "Marca al menos dos webs examinadas.")}<p class="acciones-herramienta"><a class="boton boton-principal" href="/herramientas/examen">Elegirlas</a></p>`);
  const c = compararWebs(es);
  const si = (x: boolean) => html`<span class="${x ? "nota-bien" : "nota-mal"}">${x ? "Sí" : "No"}</span>`;
  return pantalla(
    "Comparar webs",
    `${c.webs[0].host} al lado de ${c.webs.slice(1).map((w) => w.host).join(", ")}.`,
    html`<div class="envoltura-tabla" tabindex="0" role="region" aria-label="Comparación"><table class="comparar"><thead><tr><td></td>${c.webs.map((w) => html`<th scope="col"><a href="/herramientas/examen/${w.host}">${w.host}</a><b class="nota-${veredicto(w.nota).tono}">${w.nota}</b></th>`)}</tr></thead><tbody>
      ${c.areas.map((a) => html`<tr><th scope="row">${a.nombre}</th>${a.notas.map((n, i) => html`<td class="${a.mejores.includes(i) ? "gana" : ""}"><strong>${n}</strong><i style="--v:${n}%"></i></td>`)}</tr>`)}
      ${c.tiene.map((t) => html`<tr><th scope="row">${t.que}</th>${t.cada.map((x) => html`<td>${si(x)}</td>`)}</tr>`)}
    </tbody></table></div>
    ${c.leFalta.length ? html`<section class="bloque"><h2>Lo que otras tienen y ${c.webs[0].host} no</h2><ul class="corregir">${c.leFalta.map((t) => html`<li>${t}</li>`)}</ul></section>` : ""}
    <form class="formulario" method="get" action="/herramientas/comparar/comparacion.pdf" data-descarga>${c.webs.map((w) => html`<input type="hidden" name="web" value="${w.host}">`)}<h2 class="sin-margen">Para enseñársela al dueño</h2>${campoFirma("Quién firma el PDF")}<div><button class="boton boton-principal" type="submit">Descargar el PDF</button></div></form>`,
  );
}

export async function pdfComparar(url: URL): Promise<{ datos: Buffer; nombre: string } | undefined> {
  const es = paraComparar(url.searchParams.getAll("web"));
  if (es.length < 2) return undefined;
  guardarFirma(Object.fromEntries(url.searchParams));
  const c = compararWebs(es);
  const salida = join(EXAMENES, `comparacion-${c.webs[0].host}.pdf`);
  await pdfDelInforme(htmlDeLaComparacion(c, { nombre: url.searchParams.get("marca") ?? undefined, color: url.searchParams.get("color") ?? undefined }, es[0].fecha), salida, { top: "0", bottom: "0", left: "0", right: "0" });
  return { datos: readFileSync(salida), nombre: `comparacion-${c.webs[0].host}.pdf` };
}
