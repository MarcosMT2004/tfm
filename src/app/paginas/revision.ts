// Pantalla «Revisión semanal» (ronda 13): qué hay nuevo en las webs publicadas desde la última vez, qué sigue
// abierto y qué se ha arreglado. Lo que se mira y se decide está en src/revision/.
import { diaAqui } from "../mensual.js";
import { tocaRevisar, type Hallazgo } from "../../revision/evaluar.js";
import { revisables, revisionesDe, ultimas } from "../../revision/guardar.js";
import { informeRevision, repartir } from "../../revision/informe.js";
import { DIBUJOS_ESTADO, ICONOS_MENU } from "../iconos.js";
import { leerWebs } from "../registro.js";
import { enCurso, lanzar, type Tarea } from "../tareas.js";
import { bloque, cuantos, fecha, html, inicial, mayuscula, punto, vacio, type Html } from "../vista.js";
import { pantalla, TSX } from "./herramientas.js";

const dibujo = (d: string) => `<svg viewBox="0 0 16 16" fill="currentColor">${d}</svg>`;

export function lanzarRevision(): Tarea {
  return enCurso("revision") ?? lanzar({ titulo: "Revisión semanal", webId: "revision", pasos: [{ titulo: "Mirar tus webs publicadas", orden: process.execPath, args: [TSX, "src/revision/main.ts"] }], resultado: { url: "/herramientas/revision", texto: "Ver la revisión" } });
}

/** Al abrir la app y cada pocas horas: si ya han pasado siete días, se hace sola. La primera la pide Marcos. */
export function revisarSiToca() {
  const fechas = revisables(leerWebs()).flatMap((w) => revisionesDe(w.id)[0]?.fecha ?? []);
  if (tocaRevisar(fechas) && !enCurso("revision")) lanzarRevision();
}

const boton = (texto: string) => html`<form method="post" action="/herramientas/revision" data-espera="Empezando…"><button class="boton boton-principal" type="submit">${texto}</button></form>`;

const fila = (id: string, h: Hallazgo, marca: Html | string, texto = "Ya lo sé") => html`<li>${punto(h.grave ? "mal" : "neutro")}<div><h3>${marca}${mayuscula(h.que)}</h3>${h.arreglo ? html`<p><strong>Arreglo:</strong> ${h.arreglo}.</p>` : ""}</div>
  <div class="revisada-botones">${h.clave.startsWith("falta:") ? html`<a class="boton boton-pequeno" href="/herramientas/buscar?q=${encodeURIComponent(h.clave.slice(6))}">Corregir</a>` : ""}<form method="post" action="/herramientas/revision/${id}/callar"><input type="hidden" name="clave" value="${h.clave}"><button class="boton boton-pequeno" type="submit">${texto}</button></form></div></li>`;

/** Un cuadro por semana con cuántas cosas había abiertas: se ve si va a mejor. */
function semanas(id: string): Html | string {
  const rs = revisionesDe(id).slice(0, 8).reverse();
  if (rs.length < 2) return "";
  const alto = Math.max(1, ...rs.map((r) => r.hallazgos.length));
  return html`<ol class="semanas" aria-label="Cosas abiertas en cada revisión">${rs.map((r) => html`<li><b>${r.hallazgos.length}</b><i style="--v:${Math.round((r.hallazgos.length / alto) * 100)}%"></i><small>${diaAqui(r.fecha).slice(8)}/${diaAqui(r.fecha).slice(5, 7)}</small></li>`)}</ol>`;
}

export function paginaRevision(): string {
  const webs = revisables(leerWebs());
  const hechas = ultimas(leerWebs()).map((w) => ({ ...w, ...repartir(w) }));
  let cuerpo: Html;
  if (!webs.length) cuerpo = vacio("Ninguna web publicada", "Se revisan las webs de clientes que tienen su dirección puesta.", ["/anadir", "Añadir web"], "sin-webs");
  else if (!hechas.length)
    cuerpo = html`${bloque("marca", ICONOS_MENU.herramientas, "Haz la primera", `Mira ${webs.map((w) => w.nombre).join(" y ")} como un visitante, sin tocar nada. Tarda un minuto; después se repite sola cada semana.`)}<div class="acciones-herramienta">${boton("Revisar ahora")}</div>
      <section class="bloque"><h2>Qué comprueba</h2><ul class="corregir"><li>Seguridad: archivos privados a la vista, cifrado antiguo, cabeceras, candado y quién puede mandar correos con tu dominio.</li><li>Google: títulos, descripciones, sitemap y páginas con NIF que no deberían salir.</li><li>Cómo se ve: fotos y enlaces rotos, errores, páginas que se salen por los lados, animaciones sin pausa y accesibilidad.</li><li>Lo que ha escrito el cliente: erratas, faltas de ortografía y anuncios con fecha pasada.</li></ul></section>`;
  else {
    const nuevos = hechas.flatMap((w) => w.nuevos), siguen = hechas.flatMap((w) => w.siguen), arreglados = hechas.flatMap((w) => w.arreglados);
    const abiertos = nuevos.length + siguen.length;
    const urgente = [...nuevos, ...siguen].some((h) => h.grave);
    // amarillo no: que algo siga pendiente no es que la app falle (Marcos, 22-12-2026)
    cuerpo = html`${bloque(
      urgente ? "mal" : nuevos.length ? "marca" : "bien",
      urgente || nuevos.length ? ICONOS_MENU.herramientas : dibujo(DIBUJOS_ESTADO.bien),
      urgente ? "Hay algo que arreglar ya" : nuevos.length ? `${mayuscula(cuantos(nuevos.length, "cosa nueva", "cosas nuevas"))}` : hechas.some((w) => w.antes) ? "Nada nuevo" : abiertos ? "Nada urgente" : "Todo bien",
      `Última revisión: ${fecha(hechas.map((w) => w.ahora.fecha).sort().at(-1))}. Se repite sola cada semana.`,
      [[nuevos.length, nuevos.length === 1 ? "nueva" : "nuevas"], [siguen.length, siguen.length === 1 ? "sigue abierta" : "siguen abiertas"], [arreglados.length, arreglados.length === 1 ? "arreglada" : "arregladas"]],
    )}
    <div class="acciones-herramienta">${boton("Revisar ahora")}<a class="boton" href="/herramientas/revision/informe.md" download>Descargar para Obsidian</a></div>
    ${hechas.map(
      (w) => html`<section class="bloque revision"><header>${inicial(w.nombre)}<div><h2>${w.nombre}</h2><p>${new URL(w.ahora.url).hostname} · ${cuantos(w.ahora.paginas, "página", "páginas")}</p></div>${semanas(w.id)}</header>
        ${w.nuevos.length || w.siguen.length ? html`<ul class="revisadas">${w.nuevos.map((h) => fila(w.id, h, html`<mark>Nuevo</mark> `))}${w.siguen.map((h) => fila(w.id, h, ""))}</ul>` : html`<p class="revision-limpia">${punto("bien")} Nada que arreglar.</p>`}
        ${w.arreglados.length ? html`<ul class="arregladas">${w.arreglados.map((h) => html`<li>${punto("bien")} <span><strong>Arreglado:</strong> <s>${h.que}</s></span></li>`)}</ul>` : ""}
        ${w.ahora.bien.length ? html`<details><summary>${mayuscula(cuantos(w.ahora.bien.length, "cosa que está bien", "cosas que están bien"))}</summary><ul class="corregir">${w.ahora.bien.map((b) => html`<li>${b}</li>`)}</ul></details>` : ""}
        ${w.ahora.sinMirar.length ? html`<p class="nota">No se ha podido mirar: ${w.ahora.sinMirar.join("; ")}.</p>` : ""}
        ${w.callados.length ? html`<details><summary>${mayuscula(cuantos(w.callados.length, "cosa que ya sabes", "cosas que ya sabes"))}</summary><ul class="revisadas">${w.callados.map((h) => fila(w.id, h, "", "Volver a avisar"))}</ul></details>` : ""}
      </section>`,
    )}`;
  }
  return pantalla("Revisión semanal", "Tus webs publicadas, miradas de arriba abajo cada semana. Solo se mira: no se cambia nada.", cuerpo);
}

export function informeParaObsidian(): { datos: Buffer; nombre: string } | undefined {
  const hechas = ultimas(leerWebs());
  if (!hechas.length) return undefined;
  const dia = diaAqui(hechas.map((w) => w.ahora.fecha).sort().at(-1)!);
  return { datos: Buffer.from(informeRevision(dia, hechas)), nombre: `Revisión ${dia}.md` };
}
