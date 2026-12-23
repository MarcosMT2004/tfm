// Lo que comparten las pantallas de «Herramientas»: la cabecera, elegir la web y cómo se cuenta que una propuesta
// ha salido o no. Todas funcionan igual: se elige la web, se ve qué va a cambiar y se propone en GitHub; nada
// cambia hasta que Marcos lo acepta.
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { enClaro } from "../estado.js";
import { ErrorGitHub } from "../github.js";
import { DIBUJOS_ESTADO } from "../iconos.js";
import { pdfDelInforme } from "../informe-pdf.js";
import { leerWebs, type Web } from "../registro.js";
import { bloque, crudo, fallo, html, type Html, inicial, pagina, vacio } from "../vista.js";
import { leerClientes } from "./clientes.js";

/** Solo las webs que son suyas o de un cliente: en las del experimento no se propone nada. */
export type ConRepo = Web & { repo: string };

export const webs = () => leerWebs().filter((w): w is ConRepo => !!w.repo && w.tipo !== "ajena");

export const webDe = (id: string | undefined) => webs().find((w) => w.id === id) ?? (webs().length === 1 ? webs()[0] : undefined);

export const DIBUJO_BIEN = `<svg viewBox="0 0 16 16" fill="currentColor">${DIBUJOS_ESTADO.bien}</svg>`;

export const DIBUJO_MAL = `<svg viewBox="0 0 16 16" fill="currentColor">${DIBUJOS_ESTADO.mal}</svg>`;

export function pantalla(titulo: string, subtitulo: string, cuerpo: Html): string {
  return pagina({
    titulo,
    seccion: "herramientas",
    cuerpo: html`<div class="banda"><div class="migas"><a href="/herramientas">Herramientas</a> / ${titulo}</div><div class="encabezado"><div><h1>${titulo}</h1><p class="subtitulo">${subtitulo}</p></div></div></div>${cuerpo}<datalist id="clientes">${[...new Set([...leerClientes(), ...webs()].map((x) => x.nombre))].map((n) => html`<option value="${n}"></option>`)}</datalist>`,
  });
}

export const elegirWeb = (ruta: string, actual?: Web) =>
  html`<nav class="elegir-web" aria-label="Elige una web">${webs().map((x) => html`<a href="${ruta}?web=${x.id}"${crudo(x.id === actual?.id ? ' aria-current="true"' : "")}>${inicial(x.nombre)}${x.nombre}</a>`)}</nav>${actual ? "" : html`<p class="nota">Elige la web.</p>`}`;

export const sinWebs = () => vacio("Aún no hay ninguna web", "Añade una web con su repositorio de GitHub para usar esta herramienta.", ["/anadir", "Añadir web"], "sin-webs");

/** Lo que falla al hablar con GitHub, dicho siempre igual. */
export function noSePudo(titulo: string, e: any, volver: string): Html {
  if (e instanceof ErrorGitHub && e.estado === 401) return fallo(titulo, `${enClaro(e)}.`, ["/token", "Cambiar el token"], e.message);
  return e instanceof ErrorGitHub && e.estado === 403 && e.alEscribir && !e.hasta
    ? fallo("GitHub no deja proponer el cambio", "El token necesita permiso de escritura en «Contents» y «Pull requests» de este repositorio.", ["/token", "Cambiar el token"], e.message)
    : e instanceof ErrorGitHub && e.estado !== 200 ? fallo(titulo, `${enClaro(e).replace(/\.$/, "")}.`, [volver, "Volver"], e.message)
    : fallo(titulo, enClaro(e), [volver, "Volver"]);
}

/** Una rama nueva cada vez: así una propuesta sin aceptar no se machaca con la siguiente. */
export const ramaNueva = (que: string) => `guardian-${que}-${new Date().toISOString().replace(/\D/g, "").slice(0, 14)}`;

export const propuestaLista = (texto: string, url: string) =>
  html`${bloque("bien", DIBUJO_BIEN, "Propuesta lista", texto)}<p class="acciones-herramienta"><a class="boton boton-principal" href="${url}">Abrir en GitHub</a> <a class="boton" href="/herramientas">Volver a Herramientas</a></p>`;

/** Solo direcciones web normales: ni archivos del ordenador ni órdenes. */
export function hostDe(direccion: string): string | undefined {
  try {
    const u = new URL(/^[a-z]+:\/\//i.test(direccion.trim()) ? direccion.trim() : `https://${direccion.trim()}`);
    return /^https?:$/.test(u.protocol) && /^[\w.-]+\.[a-z]{2,}$/i.test(u.hostname) ? u.hostname.replace(/^www\./, "") : undefined;
  } catch {
    return undefined;
  }
}

export const TSX = resolve("node_modules/tsx/dist/cli.mjs");

/** Una hoja en PDF. No se queda ninguna copia: lleva el nombre de un cliente. */
export async function pdfDeHoja(hoja: string, papel: "A4" | "A5" = "A4"): Promise<Buffer> {
  const carpeta = join("datos", "cache", "hojas");
  mkdirSync(carpeta, { recursive: true });
  const f = join(carpeta, `${Date.now()}.pdf`);
  await pdfDelInforme(hoja, f, { top: "0", bottom: "0", left: "0", right: "0" }, papel);
  const datos = readFileSync(f);
  rmSync(f);
  return datos;
}
