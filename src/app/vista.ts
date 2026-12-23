// Piezas comunes de las pantallas: la plantilla de la página, escapar texto, fechas y un Markdown mínimo.
// Las pantallas se generan en el servidor como texto HTML: no hace falta ningún framework.
import { DIBUJOS_ESTADO, ICONOS_MENU } from "./iconos.js";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { leerWebs } from "./registro.js";

/** Escapa un texto para meterlo en HTML. Todo lo que viene de fuera (GitHub, informes) pasa por aquí. */
export function esc(v: unknown): string {
  return String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Plantilla de etiquetas: escapa lo que se interpola salvo que ya sea HTML (crudo()). */
export class Html {
  constructor(public valor: string) {}
  toString() {
    return this.valor;
  }
}
export const crudo = (s: string) => new Html(s);
export function html(partes: TemplateStringsArray, ...valores: unknown[]): Html {
  let s = partes[0];
  valores.forEach((v, i) => {
    s += (Array.isArray(v) ? v.map((x) => (x instanceof Html ? x.valor : esc(x))).join("") : v instanceof Html ? v.valor : v === false || v == null ? "" : esc(v)) + partes[i + 1];
  });
  return new Html(s);
}

const ZONA = "Europe/Madrid";

export function fecha(iso: string | number | undefined, conHora = true): string {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleString("es-ES", { timeZone: ZONA, day: "numeric", month: "short", year: "numeric", ...(conHora ? { hour: "2-digit", minute: "2-digit" } : {}) });
}

/** El día de algo, para agrupar listas: «Hoy», «Ayer» o «9 dic» (en la hora de España). */
export function diaDe(iso: string, ahora = Date.now()): string {
  const dia = (t: number | string) => new Date(t).toLocaleDateString("en-CA", { timeZone: ZONA }); // AAAA-MM-DD
  if (dia(iso) === dia(ahora)) return "Hoy";
  if (dia(iso) === dia(ahora - 86400 * 1000)) return "Ayer";
  return new Date(iso).toLocaleDateString("es-ES", { timeZone: ZONA, day: "numeric", month: "short" });
}

/** Ronda 5, mejora 15: «hace 4 min» que se pone al día solo (app.js lo recalcula cada minuto con data-relativo). */
export function cuando(iso: string | undefined): Html {
  if (!iso) return html``;
  return html`<time datetime="${new Date(iso).toISOString()}" title="${fecha(iso)}" data-relativo>${haceCuanto(iso)}</time>`;
}

/** «hace 5 min», «hace 3 h», «hace 2 días»; si es más antiguo, la fecha. */
export function haceCuanto(iso: string | number | undefined, ahora = Date.now()): string {
  if (!iso) return "";
  const s = Math.round((ahora - new Date(iso).getTime()) / 1000);
  if (s < 60) return "ahora mismo";
  if (s < 3600) return `hace ${Math.round(s / 60)} min`;
  if (s < 86400) return `hace ${Math.round(s / 3600)} h`;
  if (s < 86400 * 7) return `hace ${Math.round(s / 86400)} ${Math.round(s / 86400) === 1 ? "día" : "días"}`;
  return fecha(iso, false);
}

/** Primera letra en mayúscula (los avisos del Guardián vienen en minúscula para poder ir detrás de «:»). */
export const mayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** «1 frenado», «4 frenados»: el número con la palabra bien puesta. */
export const cuantos = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

// («always»: si no, en español 2136 sale sin punto y 21.360 con él, y en una tabla parecen fallos)
export const num = (n: number, decimales = 1) => n.toLocaleString("es-ES", { maximumFractionDigits: decimales, useGrouping: "always" });

export function duracion(seg: number | undefined): string {
  if (seg == null) return "";
  return seg < 90 ? `${seg} s` : `${Math.round(seg / 60)} min`;
}

export type Tono = "bien" | "mal" | "aviso" | "neutro" | "acento";

export function chip(texto: string, tono: Tono = "neutro") {
  return html`<span class="chip chip-${tono}">${texto}</span>`;
}

/**
 * El estado de algo, como un icono pequeño con forma propia (no solo color, para quien no distingue colores).
 * Los dibujos salen del arco del logo (iconos.ts). Se pinta con el color del estado (CSS).
 */
export function punto(tono: Tono | "hueco") {
  return crudo(`<svg class="punto punto-${tono}" viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true">${DIBUJOS_ESTADO[tono]}</svg>`);
}

/** La inicial de una web en un cuadradito, para reconocerla de un vistazo (como los proyectos de Vercel). */
export function inicial(nombre: string) {
  return html`<span class="inicial" aria-hidden="true">${[...nombre.trim()][0]?.toUpperCase() ?? "?"}</span>`;
}

/** La pantalla de la app para una propuesta de GitHub («…/pull/7»). Lo que no sea una propuesta se deja como está. */
export const enlacePropuesta = (web: string, url: string) => url.replace(/^https:\/\/github\.com\/.*\/pull\/(\d+)$/, `/web/${web}/propuesta/$1`);
/** Propuesta hecha: lo siguiente es verla y aceptarla. */
export const aVerla = (w: { id: string }, url: string) => ({ redirigir: enlacePropuesta(w.id, url) });

/** Las ayudas que lleva el nombre de un campo en el panel («Título (por ejemplo «Il muro»)», «Series (Aer, Retratos…)») sobran al decir dónde está. */
export const sinAyudas = (campo: string) => campo.replace(/\s*\((?:(?:opcional|por ejemplo|p\. ?ej|ej\.|deja )[^()]*|[^()]*…)\)/gi, "");

/** «Proyectos › Casa del lago › Título»: lo de delante, suave; el campo, que es lo que se busca, destacado. */
export function ruta(campo: string): Html {
  campo = sinAyudas(campo);
  const corte = campo.lastIndexOf(" › ") + 3;
  return corte > 2 ? html`<span class="ruta"><span>${campo.slice(0, corte)}</span>${campo.slice(corte)}</span>` : html`<span class="ruta">${campo}</span>`;
}

/** Markdown mínimo: títulos, listas, negrita, código, enlaces, párrafos y bloques <details>. Escapa todo. */
export function markdown(md: string): Html {
  const linea = (t: string) =>
    esc(t)
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|\.{0,2}\/?[\w./-]+)\)/g, '<a href="$2">$1</a>');
  const out: string[] = [];
  let lista = false;
  let codigo: string[] | null = null;
  const cerrarLista = () => {
    if (lista) out.push("</ul>");
    lista = false;
  };
  for (const l of md.split(/\r?\n/)) {
    if (codigo) {
      if (l.startsWith("```")) {
        out.push(`<pre>${esc(codigo.join("\n"))}</pre>`);
        codigo = null;
      } else codigo.push(l);
      continue;
    }
    if (l.startsWith("```")) {
      cerrarLista();
      codigo = [];
      continue;
    }
    let m: RegExpMatchArray | null;
    if ((m = l.match(/^(#{1,4}) (.*)$/))) {
      cerrarLista();
      const n = Math.min(m[1].length + 1, 4);
      out.push(`<h${n}>${linea(m[2])}</h${n}>`);
    } else if ((m = l.match(/^\s*(?:[-*]|\d+\.) (.*)$/))) {
      if (!lista) out.push("<ul>");
      lista = true;
      out.push(`<li>${linea(m[1])}</li>`);
    } else if ((m = l.match(/^<details><summary>(.*)<\/summary>$/))) {
      cerrarLista();
      out.push(`<details><summary>${esc(m[1])}</summary>`);
    } else if (l.trim() === "</details>") {
      cerrarLista();
      out.push("</details>");
    } else if (l.trim() === "") cerrarLista();
    else {
      cerrarLista();
      out.push(`<p>${linea(l)}</p>`);
    }
  }
  cerrarLista();
  if (codigo) out.push(`<pre>${esc(codigo.join("\n"))}</pre>`);
  return crudo(out.join("\n"));
}

export interface Pagina {
  titulo: string;
  seccion?: "webs" | "cifras" | "probar" | "pendiente" | "herramientas";
  webId?: string; // la web que se está viendo, para marcarla en el menú
  cuerpo: Html;
}

/** El último estado conocido de cada web, para el menú lateral. Lo rellena estadoWeb(). */
// Se guarda también en disco: así, nada más arrancar la app, el menú ya sale con los puntos de color en
// cualquier pantalla (antes salían huecos hasta abrir Mis webs).
export const ARCHIVO_TONOS = join("datos", "cache", "tonos.json");
export const ultimoTono = new Map<string, Tono>(leerTonos());
function leerTonos(): [string, Tono][] {
  try {
    return existsSync(ARCHIVO_TONOS) ? Object.entries(JSON.parse(readFileSync(ARCHIVO_TONOS, "utf-8"))) : [];
  } catch {
    return []; // archivo roto: se empieza de cero
  }
}
/** Apunta (o borra, con undefined) el último estado de una web y lo guarda si ha cambiado. */
export function apuntarTono(id: string, tono: Tono | undefined) {
  if (ultimoTono.get(id) === tono) return;
  if (tono) ultimoTono.set(id, tono);
  else ultimoTono.delete(id);
  try {
    mkdirSync(dirname(ARCHIVO_TONOS), { recursive: true });
    writeFileSync(ARCHIVO_TONOS, JSON.stringify(Object.fromEntries(ultimoTono)));
  } catch {
    /* si no se puede guardar, el menú sigue funcionando con lo de memoria */
  }
}


/** Cuántas cosas hay en «Pendiente» y si alguna corre prisa, para el número del menú. Lo apuntan Mis webs y Pendiente. */
let porHacer = { cuantas: 0, urgente: false };
export function apuntarPendientes(cuantas: number, urgente: boolean) {
  porHacer = { cuantas, urgente };
}

// [sección, dirección, nombre, icono]
const MENU: [Pagina["seccion"], string, string, string][] = [
  ["webs", "/", "Webs", ICONOS_MENU.webs],
  ["pendiente", "/pendiente", "Pendiente", ICONOS_MENU.pendiente],
  ["herramientas", "/herramientas", "Herramientas", ICONOS_MENU.herramientas],
  ["probar", "/probar", "Probar", ICONOS_MENU.probar],
  ["cifras", "/cifras", "Resultados", ICONOS_MENU.cifras],
];

/** Una entrada del menú. El número de «Pendiente» se lee también en palabras (aria-description). */
function entradaMenu([seccion, href, texto, icono]: (typeof MENU)[number], p: Pagina): string {
  const actual = seccion !== p.seccion ? "" : p.webId ? ' aria-current="true"' : ' aria-current="page"';
  const n = seccion === "pendiente" ? porHacer.cuantas : 0;
  const describe = n ? ` aria-description="${cuantos(n, "cosa pendiente", "cosas pendientes")}"` : "";
  const contador = n ? `<b class="contador${porHacer.urgente ? " contador-mal" : ""}" aria-hidden="true">${n}</b>` : "";
  // en el móvil no cabe «Herramientas» entre cinco entradas: se ve «Útiles» (el lector de pantalla lee el largo)
  const nombre = seccion === "herramientas" ? `<span class="nombre-largo">${texto}</span><span class="nombre-corto" aria-hidden="true">Útiles</span>` : texto;
  return `<a href="${href}"${actual}${describe}>${icono}${nombre}${contador}</a>`;
}

function menuWebs(actual?: string): Html {
  const webs = leerWebs().filter((w) => w.tipo !== "ajena"); // las del experimento no se vigilan
  if (!webs.length) return html``;
  return html`<nav class="lateral-webs" aria-label="Tus webs"><p>Tus webs</p>${webs.map((w) => {
    const tono = ultimoTono.get(w.id);
    return html`<a href="/web/${w.id}"${crudo(w.id === actual ? ' aria-current="page"' : "")}${crudo(tono === "mal" ? ' title="Último cambio frenado"' : "")}>${inicial(w.nombre)}<span>${w.nombre}</span>${punto(tono ?? "hueco")}</a>`;
  })}</nav>`;
}

/** Dibujos de las pantallas vacías: líneas grises y un solo punto lima (el ojo del logo). Hechos con Higgsfield. */
export const DIBUJOS = ["sin-webs", "sin-cambios", "nada-pendiente", "sin-copia", "sin-resultados"] as const;
export type Dibujo = (typeof DIBUJOS)[number];
const dibujos = new Map<Dibujo, string>();
/** Lee el SVG una vez y lo marca como decorativo; va dentro de la página para que el CSS le dé el color y el grosor. */
function dibujo(nombre: Dibujo): Html {
  if (!dibujos.has(nombre)) {
    const svg = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "estatico", "dibujos", `${nombre}.svg`), "utf8");
    // Las rayas seguidas llevan class="trazo" y pathLength="1" para que el CSS las dibuje solas al abrir
    // (fluidez, 12-12-2026); las de puntos (stroke-dasharray) solo aparecen, porque su trazo ya es discontinuo.
    const trazos = svg.replace(/<path (?![^>]*stroke-dasharray)/g, '<path class="trazo" pathLength="1" ');
    dibujos.set(nombre, trazos.trim().replace("<svg ", '<svg class="dibujo" aria-hidden="true" focusable="false" '));
  }
  return crudo(dibujos.get(nombre)!);
}

/** Cuando no hay nada que enseñar: qué pasa y cómo seguir (con un dibujo, si se pide). */
export function vacio(titulo: string, texto: string, accion?: [direccion: string, texto: string], conDibujo?: Dibujo): Html {
  const boton = accion ? html`<a class="boton" href="${accion[0]}">${accion[1]}</a>` : "";
  if (!conDibujo) return html`<div class="estado-vacio"><h2>${titulo}</h2><p>${texto}</p>${boton}</div>`;
  return html`<div class="estado-vacio con-dibujo">${dibujo(conDibujo)}<div><h2>${titulo}</h2><p>${texto}</p>${boton}</div></div>`;
}

/** Cuando algo falla: qué ha fallado, qué significa y cómo arreglarlo. */
export function fallo(titulo: string, texto: string, accion?: [direccion: string, texto: string], detalle?: string): Html {
  return html`<div class="estado-error" role="alert"><h2>${titulo}</h2><p>${texto}</p>${accion ? html`<a class="boton" href="${accion[0]}">${accion[1]}</a>` : ""}${detalle ? html`<details><summary>Detalle técnico</summary><pre>${detalle}</pre></details>` : ""}</div>`;
}

// El logo va dentro de la página (no como <img>) para poder mover su punto; sin su <style>, que afectaría a todo.
const LOGO = readFileSync(new URL("./estatico/icono.svg", import.meta.url), "utf-8")
  .replace(/<style>.*?<\/style>/s, "")
  .replace("<svg ", '<svg width="30" height="30" aria-hidden="true" ');

/** «Datos de GitHub de hace 4 min»: si la pantalla enseña lo que ya se sabía mientras llega lo nuevo (mejora 1). */
export function lineaEdad(segundos: number, porQue?: string): string {
  if (segundos < 600) return ""; // hasta 10 minutos no merece la pena decirlo
  const cuanto = segundos < 3600 ? `${Math.round(segundos / 60)} min` : segundos < 86400 ? `${Math.round(segundos / 3600)} h` : `${Math.round(segundos / 86400)} días`;
  // si GitHub no contesta, lo nuevo no va a llegar solo: se dice por qué
  if (porQue) return `<p class="edad-datos edad-sin-internet" role="status"><strong>Lo que ves es de hace ${cuanto}.</strong> ${esc(porQue)}. <a href="/token">Revisar la conexión</a></p>`;
  return `<p class="edad-datos" role="status">Datos de GitHub de hace ${cuanto}. Se están poniendo al día; si hay algo nuevo, te avisará.</p>`;
}

/** Aviso fijo arriba mientras está el modo sin internet (ronda 5, mejora 5). */
export function lineaSinInternet(): string {
  return `<p class="edad-datos edad-sin-internet" role="status"><strong>Modo sin internet.</strong> Lo que ves es lo último que se guardó; no se pregunta a GitHub. <a href="/token">Volver a conectar</a></p>`;
}

export function pagina(p: Pagina): string {
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.titulo)} · Guardián</title>
<link rel="icon" href="/estatico/icono.svg" type="image/svg+xml">
<meta name="theme-color" content="#08090b">
<link rel="preload" href="/estatico/fuentes/figtree.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/estatico/fuentes/bricolage-grotesque.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/estatico/estilos.css">
<link rel="expect" href="#contenido" blocking="render">
<script src="/estatico/app.js"></script>
</head>
<body>
<a class="saltar" href="#contenido">Ir al contenido</a>
<header class="lateral">
  <a class="marca" href="/">${LOGO.trim()}Guardián</a>
  <nav class="menu" aria-label="Principal">${MENU.map((m) => entradaMenu(m, p)).join("")}</nav>
  ${menuWebs(p.webId)}
  <div class="pie"><span>Nada cambia en tus webs hasta que tú lo aceptas.</span><a href="/token">Conexión con GitHub</a></div>
</header>
<main id="contenido">
<!--edad-->
${p.cuerpo}
</main>
</body>
</html>`;
}

/**
 * El bloque de color que abre una pantalla (uno por pantalla, ver DESIGN.md): el color del estado, una frase
 * grande y hasta tres cifras. «marca» (lima) es para lo que no es un estado, como los resultados.
 */
export function bloque(tono: "bien" | "aviso" | "mal" | "marca", dibujo: string, titulo: Html | string, texto: Html | string, cifras: [number | string, string, string?][] = []): Html {
  return html`<section class="resumen-estado resumen-${tono}">
    <span class="resumen-icono" aria-hidden="true">${crudo(dibujo)}</span>
    <div><h2>${titulo}</h2><p>${texto}</p></div>
    ${cifras.length ? html`<dl class="resumen-cifras">${cifras.map(([n, t, enlace]) => html`<div><dt>${enlace ? html`<a href="${enlace}"><b>${n}</b> ${t}</a>` : html`<b>${n}</b> ${t}`}</dt></div>`)}</dl>` : ""}
  </section>`;
}
