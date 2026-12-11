import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
// Piezas comunes de las pantallas: la plantilla de la página, escapar texto, fechas y un Markdown mínimo.
// Las pantallas se generan en el servidor como texto HTML: no hace falta ningún framework.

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

/** Números a la española: 3,8 en vez de 3.8. */
export const num = (n: number, decimales = 1) => n.toLocaleString("es-ES", { maximumFractionDigits: decimales });

export function duracion(seg: number | undefined): string {
  if (seg == null) return "";
  return seg < 90 ? `${seg} s` : `${Math.round(seg / 60)} min`;
}

export type Tono = "bien" | "mal" | "aviso" | "neutro" | "acento";

export function chip(texto: string, tono: Tono = "neutro") {
  return html`<span class="chip chip-${tono}">${texto}</span>`;
}

export function punto(tono: Tono) {
  return html`<span class="punto punto-${tono}" aria-hidden="true"></span>`;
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
  seccion?: "webs" | "anadir" | "cifras" | "probar";
  cuerpo: Html;
}

// [sección, dirección, nombre, nombre corto para el móvil]
const MENU: [Pagina["seccion"], string, string, string][] = [
  ["webs", "/", "Mis webs", "Webs"],
  ["anadir", "/anadir", "Añadir web", "Añadir"],
  ["probar", "/probar", "Probar un cambio", "Probar"],
  ["cifras", "/cifras", "Cifras", "Cifras"],
];

// Icono hecho con Higgsfield (si está en estatico/icono.svg); si no, el escudo dibujado aquí.
const ICONO = existsSync(join(dirname(fileURLToPath(import.meta.url)), "estatico", "icono.svg"));

export function pagina(p: Pagina): string {
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.titulo)} · Guardián</title>
${ICONO ? `<link rel="icon" href="/estatico/icono.svg" type="image/svg+xml">` : `<link rel="icon" href="data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M8 1 2 3.5v4C2 11 4.6 14 8 15c3.4-1 6-4 6-7.5v-4z" fill="#00463C"/></svg>')}">`}
<meta name="theme-color" content="#00463c">
<link rel="preload" href="/estatico/fuentes/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/estatico/fuentes/inter-tight.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/estatico/estilos.css">
<script src="/estatico/app.js" defer></script>
</head>
<body>
<a class="saltar" href="#contenido">Ir al contenido</a>
<header class="cabecera">
  <div class="contenedor cabecera-dentro">
    <a class="marca" href="/">${ICONO ? `<img src="/estatico/icono.svg" width="28" height="28" alt="">` : `<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M8 1 2 3.5v4C2 11 4.6 14 8 15c3.4-1 6-4 6-7.5v-4z" fill="currentColor"/></svg>`}<span>Guardián</span></a>
    <nav class="menu">${MENU.map(([s, href, t, c]) => `<a href="${href}"${s === p.seccion ? ' aria-current="page"' : ""}><span class="largo">${t}</span><span class="corto">${c}</span></a>`).join("")}</nav>
  </div>
</header>
<main class="contenedor" id="contenido">
${p.cuerpo}
</main>
<footer class="pie"><div class="contenedor"><span>Cliente Torpe + Guardián</span><span>Solo lee GitHub: la app no publica ni cambia nada en tus webs. <a href="/token">Token de GitHub</a></span></div></footer>
</body>
</html>`;
}
