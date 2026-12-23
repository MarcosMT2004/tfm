// Idea 2 de la tercera ronda: lo que pega el cliente puede traer terceros. Un vídeo de YouTube, un mapa de
// Google o una publicación de Instagram hacen que la web mande datos del visitante a Google o a Meta sin
// pedirle permiso (protección de datos: RGPD y la ley española de cookies). En Alemania ya hay multas
// solo por cargar las fuentes de Google desde sus servidores (juzgado de Múnich, 20-1-2022).
//
// La comprobación: se leen las páginas generadas, antes y después del cambio, y se apuntan los sitios de
// fuera de los que la web carga algo (iframe, script, hoja de estilos, foto, vídeo). Si aparece uno
// nuevo, se avisa sin frenar y se propone la forma que no rastrea. Se lee el HTML, sin abrir el
// navegador: es inmediato y siempre da lo mismo. Lo que un script de fuera cargue después no se ve
// (por eso el script nuevo ya avisa por sí mismo).
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import type { Aviso } from "./comprobaciones.js";

// Solo lo que se CARGA al abrir la página; un enlace normal (<a href>) no manda nada a nadie.
// La dirección puede ir entre comillas o sin ellas (el HTML comprimido las quita: src=https://…).
const CARGA = /<(iframe|script|img|source|video|audio|embed|link)\b[^>]*?\s(?:src|href|data-src)\s*=\s*(?:["']([^"']+)["']|([^\s"'>]+))[^>]*>/gi;

/** Dominios de fuera de los que la página carga algo, ordenados y sin repetir. */
export function sitiosDeFuera(html: string): string[] {
  const sitios = new Set<string>();
  for (const m of html.matchAll(CARGA)) {
    const [etiqueta, tipo, conComillas, sinComillas] = m;
    const url = conComillas ?? sinComillas;
    if (tipo.toLowerCase() === "link" && !/rel\s*=\s*["']?[^"'>]*?(stylesheet|preload|icon)/i.test(etiqueta)) continue;
    const r = /^(?:https?:)?\/\/([^/?#:]+)/i.exec(url.trim());
    // «//assets/foto.jpg» no es otra web: es una barra de más
    if (r?.[1].includes(".")) sitios.add(r[1].toLowerCase());
  }
  return [...sitios].sort();
}

/** Qué es cada sitio conocido y cómo usarlo sin mandar datos al abrir la página. */
const CONOCIDOS: { patron: RegExp; nombre: string; hacer: string }[] = [
  { patron: /(^|\.)youtube-nocookie\.com$/, nombre: "", hacer: "" }, // ya es la forma sin cookies
  { patron: /(^|\.)(youtube\.com|youtu\.be|ytimg\.com)$/, nombre: "YouTube (Google)", hacer: "cambia en el código del vídeo «youtube.com» por «youtube-nocookie.com», o pon una imagen que enlace al vídeo" },
  { patron: /(^|\.)(fonts\.googleapis\.com|fonts\.gstatic\.com)$/, nombre: "Google Fonts", hacer: "descarga la letra y súbela con la web en vez de cargarla de Google" },
  { patron: /(^|\.)google\.[a-z.]+$|(^|\.)googleapis\.com$|(^|\.)gstatic\.com$/, nombre: "Google (mapas u otros servicios)", hacer: "pon una imagen del mapa que enlace a Google Maps, en vez del mapa incrustado" },
  { patron: /(^|\.)(googletagmanager\.com|google-analytics\.com|doubleclick\.net)$/, nombre: "estadísticas o anuncios de Google", hacer: "esto necesita el aviso de cookies con permiso previo; consúltalo antes de publicar" },
  { patron: /(^|\.)(instagram\.com|cdninstagram\.com|facebook\.com|facebook\.net|fbcdn\.net)$/, nombre: "Instagram o Facebook (Meta)", hacer: "pon una captura de la publicación que enlace a ella, en vez de incrustarla" },
  { patron: /(^|\.)(twitter\.com|x\.com|twimg\.com)$/, nombre: "X (Twitter)", hacer: "pon una captura que enlace a la publicación, en vez de incrustarla" },
  { patron: /(^|\.)(tiktok\.com|tiktokcdn\.com)$/, nombre: "TikTok", hacer: "pon una imagen que enlace al vídeo, en vez de incrustarlo" },
  { patron: /(^|\.)(vimeo\.com|vimeocdn\.com)$/, nombre: "Vimeo", hacer: "añade «?dnt=1» al final de la dirección del vídeo para que no rastree" },
  { patron: /(^|\.)(spotify\.com|scdn\.co)$/, nombre: "Spotify", hacer: "pon un enlace a Spotify en vez del reproductor incrustado" },
];

export interface EntradaTerceros {
  antes: string[]; // HTML de cada página de la web publicada
  despues: string[]; // HTML de cada página con el cambio
  cambios: { etiqueta: string; despues: any }[];
}

export function avisosDeTerceros(e: EntradaTerceros): Aviso[] {
  const ya = new Set(e.antes.flatMap(sitiosDeFuera));
  const nuevos = [...new Set(e.despues.flatMap(sitiosDeFuera))].filter((s) => !ya.has(s));
  const avisos: Aviso[] = [];
  for (const sitio of nuevos) {
    const c = CONOCIDOS.find((k) => k.patron.test(sitio));
    if (c && !c.nombre) continue; // forma sin cookies: nada que avisar
    // el campo donde el cliente lo pegó: el que contiene ese dominio
    const campo = e.cambios.find((x) => typeof x.despues === "string" && x.despues.toLowerCase().includes(sitio.replace(/^www\./, "")));
    avisos.push({
      grave: false,
      donde: campo?.etiqueta ?? "la web",
      general: campo ? undefined : true,
      que: `con este cambio la web empieza a cargar contenido de ${c ? c.nombre : sitio} (${sitio}) al abrirse: manda datos del visitante a otra empresa sin pedirle permiso (protección de datos y cookies)`,
      hacer: c?.hacer ?? "si no hace falta, quítalo; si hace falta, tiene que ir detrás del aviso de cookies",
    });
  }
  return avisos;
}

/** HTML de todas las páginas de una carpeta generada (sin node_modules ni carpetas ocultas). */
export function htmlDeLaWeb(dir: string, base = dir, salida = new Map<string, string>()): Map<string, string> {
  if (!existsSync(dir)) return salida;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith(".") || e.name === "node_modules") continue;
    const r = join(dir, e.name);
    if (e.isDirectory()) htmlDeLaWeb(r, base, salida);
    else if (e.name.endsWith(".html")) salida.set(relative(base, r).replaceAll("\\", "/"), readFileSync(r, "utf-8"));
  }
  return salida;
}
