// Herramienta «Entregar una web»: la lista de comprobaciones y la guía del cliente. Lo que hace, en src/entrega/.
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { A_MANO, listaDeEntrega } from "../../entrega/lista.js";
import type { Examen } from "../../examen/puntuar.js";
import { fallosDelPanel } from "../../limites-panel.js";
import { estadoWeb } from "../estado.js";
import { leerArchivo } from "../github.js";
import { guardarJson, leerJson } from "../guardar.js";
import { DIBUJOS_ESTADO } from "../iconos.js";
import { panelDe } from "../puesta-en-marcha.js";
import { buscarWeb, type Web } from "../registro.js";
import { enCurso, lanzar, type Tarea } from "../tareas.js";
import { bloque, cuantos, fallo, fecha, html, mayuscula, punto } from "../vista.js";
import { DIBUJO_BIEN, elegirWeb, pantalla, sinWebs, TSX, webDe, webs } from "./comun.js";
import { campoFirma, firma, guardarFirma } from "./firma.js";

const carpetaEntrega = (id: string) => join("datos", "cache", "entregas", id);

const ENTREGAS = "datos/entregas.json"; // lo que Marcos ha marcado a mano, por web
const leerHechas = (): Record<string, string[]> => leerJson(ENTREGAS, {});

const urlDe = (e: { web: Web; repo?: { web?: string } }) => e.web.url ?? e.repo?.web;

export const guiaEntrega = (id: string) => {
  const f = join(carpetaEntrega(id), "guia.pdf");
  return buscarWeb(id) && existsSync(f) ? { datos: readFileSync(f), nombre: `guia-${id}.pdf` } : undefined;
};

export async function paginaEntrega(id?: string): Promise<string> {
  const w = webDe(id);
  let cuerpo = html``;
  if (w) {
    const e = await estadoWeb(w, false);
    const f = join(carpetaEntrega(w.id), "examen.json");
    const examen: Examen | undefined = existsSync(f) ? JSON.parse(readFileSync(f, "utf-8")) : undefined;
    const conPanel = w.copia && existsSync(join(w.copia, ".pages.yml"));
    const lista = listaDeEntrega({ repo: e.repo, alDia: e.alDia, correo: e.correo, examen, ...(conPanel ? { noCaben: fallosDelPanel(w.copia!, ".pages.yml") } : {}), hechas: leerHechas()[w.id] ?? [], instalar: `/web/${w.id}/instalar` });
    const faltan = lista.filter((p) => p.estado === "mal").length;
    const tuyas = lista.filter((p) => p.estado === "tuya").length;
    const guia = existsSync(join(carpetaEntrega(w.id), "guia.pdf"));
    cuerpo = html`
      ${examen ? bloque(faltan ? "aviso" : tuyas ? "marca" : "bien", faltan ? `<svg viewBox="0 0 16 16" fill="currentColor">${DIBUJOS_ESTADO.aviso}</svg>` : DIBUJO_BIEN, faltan ? `${mayuscula(cuantos(faltan, "cosa que arreglar", "cosas que arreglar"))}` : tuyas ? "Falta tu parte" : "Lista para entregar", tuyas ? `${mayuscula(cuantos(tuyas, "cosa solo la puedes", "cosas solo las puedes"))} comprobar tú. Mirada el ${fecha(examen.fecha)}.` : `Mirada el ${fecha(examen.fecha)}.`) : ""}
      ${guia ? html`<section class="bloque guia-lista"><div><h2>La guía del cliente</h2><p>Cómo entrar en su panel, qué cambia cada campo y dónde sale en la web, con capturas.</p></div><a class="boton boton-principal" href="/herramientas/entrega/${w.id}/guia.pdf" download>Descargar el PDF</a></section>` : ""}
      ${
        examen
          ? html`<ul class="puntos">${lista.map((p) => html`<li class="punto-${p.estado}">${p.estado === "tuya" || A_MANO.some((a) => a.id === p.id) ? html`<form method="post" action="/herramientas/entrega/${w.id}/marcar"><input type="hidden" name="que" value="${p.id}"><button type="submit" class="marca-hecha" aria-label="${p.estado === "bien" ? "Quitar la marca" : "Marcar como hecho"}: ${p.que}">${p.estado === "bien" ? punto("bien") : ""}</button></form>` : punto(p.estado === "bien" ? "bien" : "aviso")}<div><strong>${p.que}</strong>${p.hacer ? html`<p>${p.hacer}.</p>` : ""}</div>${p.enlace ? html`<a class="boton" href="${p.enlace}">Ir</a>` : ""}</li>`)}</ul>`
          : ""
      }
      <form class="formulario" method="post" action="/herramientas/entrega" data-espera="Empezando…"><input type="hidden" name="web" value="${w.id}">
        <h2 class="sin-margen">${examen ? "Prepararla otra vez" : "Preparar la entrega"}</h2>
        <p class="nota">Se visita la web publicada como un cliente más${w.copia && w.config && existsSync(w.copia) ? " y se hacen las capturas de la guía en la copia de este ordenador. Tarda unos minutos" : ". En este ordenador no hay copia de la web, así que la guía irá sin capturas"}.</p>
        ${campoFirma("Quién firma la guía")}
        <div class="campo"><label for="contacto">Cómo te piden ayuda</label><input type="text" id="contacto" name="contacto" value="${firma().contacto}" placeholder="Escríbeme y te contesto en el día" maxlength="160"></div>
        <div><button class="boton${examen ? "" : " boton-principal"}" type="submit">Preparar</button></div>
      </form>`;
  }
  return pantalla("Entregar una web", "Lo que hay que mirar antes de darle la web al cliente y la guía para que la use sin llamarte.", webs().length ? html`${elegirWeb("/herramientas/entrega", w)}${cuerpo}` : sinWebs());
}

export function marcarEntrega(id: string, que: string) {
  if (!buscarWeb(id) || !A_MANO.some((p) => p.id === que)) return;
  const todas = leerHechas();
  const suyas = new Set(todas[id] ?? []);
  if (!suyas.delete(que)) suyas.add(que);
  guardarJson(ENTREGAS, { ...todas, [id]: [...suyas] });
}

export async function prepararEntrega(v: Record<string, string>): Promise<{ tarea?: Tarea; error?: string }> {
  const w = webDe(v.web);
  if (!w) return { error: "Elige una web." };
  guardarFirma(v);
  const id = `entrega-${w.id}`;
  const ya = enCurso(id);
  if (ya) return { tarea: ya };
  const e = await estadoWeb(w, false);
  const url = urlDe(e);
  if (!url) return { error: "No se sabe la dirección de esta web. Ponla en GitHub, en «Website» del repositorio." };
  const carpeta = carpetaEntrega(w.id);
  mkdirSync(carpeta, { recursive: true });
  const panel = await leerArchivo(w.repo, ".pages.yml", "main").catch(() => undefined);
  const guia = [TSX, "src/entrega/main.ts", "--nombre", w.nombre, "--panel", panelDe(w.repo!), "--web", url, "--carpeta", carpeta];
  if (panel?.includes("deshacer.yml")) guia.push("--botones");
  if (v.marca?.trim()) guia.push("--marca", v.marca.trim());
  if (/^#[0-9a-f]{6}$/i.test(v.color ?? "")) guia.push("--color", v.color);
  if (v.contacto?.trim()) guia.push("--contacto", v.contacto.trim());
  const conCopia = w.copia && w.config && existsSync(w.copia) && existsSync(w.config);
  return {
    tarea: lanzar({
      titulo: `Preparar la entrega de ${w.nombre}`,
      webId: id,
      pasos: [
        { titulo: "Mirar la web publicada", orden: process.execPath, args: [TSX, "src/examen/main.ts", "--url", url, "--carpeta", carpeta], codigosBien: [1] }, // si no se abre, la lista lo dice y la guía sale igual
        // si la copia no se puede generar, la guía sale sin capturas en vez de quedarse sin guía
        ...(conCopia ? [{ titulo: "Capturas de la guía", orden: process.execPath, args: [TSX, "src/cliente-torpe/mapa.ts", "--web", w.config!, "--copia", w.copia!, "--salida", join(carpeta, "guia")], codigosBien: [1] }] : []),
        { titulo: "Guía en PDF", orden: process.execPath, args: guia },
      ],
      resultado: { url: `/herramientas/entrega?web=${w.id}`, texto: "Ver la lista" },
    }),
  };
}

export const errorEntrega = (error: string) => pantalla("Entregar una web", "", fallo("No se puede preparar", error, ["/herramientas/entrega", "Volver"]));
