// Idea 3 (segunda ronda): si el cliente cambia el nombre de una página (renombra una entrada o cambia su
// «slug»), la dirección vieja deja de existir y los enlaces que ya compartió (Instagram, WhatsApp, Google)
// dan error 404. El Guardián compara las páginas generadas antes y después:
//   - una página que desaparece y otra nueva con casi el mismo texto → cambio de nombre: se redirige
//   - una página que desaparece sin otra parecida → borrada: se avisa
// La redirección se escribe en «_redirects» (Netlify y Cloudflare) o, en GitHub Pages, como una página
// mínima en la dirección vieja que lleva a la nueva.
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import type { Aviso } from "./comprobaciones.js";

export interface Par {
  de: string; // dirección vieja
  a: string | undefined; // dirección nueva (undefined: borrada)
}

/** «obras/azul/index.html» → «/obras/azul/»; «aviso-legal.html» → «/aviso-legal.html». */
export function urlDePagina(archivo: string): string {
  return "/" + archivo.replace(/(^|\/)index\.html$/, "$1");
}

const palabras = (t: string) => new Set(t.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean));

/** Parecido entre dos textos: palabras en común / palabras en total (de 0 a 1). */
function parecido(a: string, b: string): number {
  const x = palabras(a), y = palabras(b);
  const comunes = [...x].filter((p) => y.has(p)).length;
  return comunes / (x.size + y.size - comunes || 1);
}

export const PARECIDO_MINIMO = 0.5;

/** Páginas que ya no están (con la nueva que más se le parece, si se parece lo bastante). */
export function emparejar(antes: Map<string, string>, despues: Map<string, string>): Par[] {
  const nuevas = [...despues.keys()].filter((p) => !antes.has(p));
  return [...antes.keys()]
    .filter((p) => !despues.has(p) && !/(^|\/)404(\.html|\/index\.html)$/.test(p))
    .map((p) => {
      const mejor = nuevas.map((n) => ({ n, s: parecido(antes.get(p)!, despues.get(n)!) })).sort((a, b) => b.s - a.s)[0];
      return { de: urlDePagina(p), a: mejor && mejor.s >= PARECIDO_MINIMO ? urlDePagina(mejor.n) : undefined };
    });
}

/**
 * Pone las redirecciones que faltan. Devuelve lo añadido.
 *   - «_redirects» (Netlify, Cloudflare): una línea «/vieja /nueva 301» por página.
 *   - una carpeta acabada en «/» («public/», para GitHub Pages, que no tiene redirecciones): en la
 *     dirección vieja, una página mínima que lleva a la nueva (y le dice a Google cuál es la buena).
 */
export function anadirRedirecciones(carpeta: string, archivo: string, pares: Par[]): string[] {
  if (archivo.endsWith("/")) {
    const hechas: string[] = [];
    for (const p of pares.filter((x) => x.a)) {
      const rel = archivo + (p.de.endsWith("/") ? p.de.slice(1) + "index.html" : p.de.slice(1));
      if (existsSync(join(carpeta, rel))) continue;
      mkdirSync(dirname(join(carpeta, rel)), { recursive: true });
      // enlace relativo a la página nueva: así funciona aunque la web viva en una subcarpeta
      const desde = p.de.endsWith("/") ? p.de.slice(0, -1) || "/" : posix.dirname(p.de);
      const url = (posix.relative(desde, p.a!) || ".") + (p.a!.endsWith("/") ? "/" : "");
      writeFileSync(join(carpeta, rel), `<!doctype html>\n<meta charset="utf-8">\n<title>Esta página ha cambiado de dirección</title>\n<meta http-equiv="refresh" content="0; url=${url}">\n<link rel="canonical" href="${url}">\n<p>Esta página está ahora en <a href="${url}">${p.a}</a>.</p>\n`);
      hechas.push(rel);
    }
    return hechas;
  }
  const ruta = join(carpeta, archivo);
  const hay = existsSync(ruta) ? readFileSync(ruta, "utf-8") : "";
  const yaEstan = new Set(hay.split("\n").map((l) => l.trim().split(/\s+/)[0]));
  const nuevas = pares.filter((p) => p.a && !yaEstan.has(p.de)).map((p) => `${p.de} ${p.a} 301`);
  if (nuevas.length) {
    mkdirSync(dirname(ruta), { recursive: true });
    appendFileSync(ruta, (hay && !hay.endsWith("\n") ? "\n" : "") + nuevas.join("\n") + "\n");
  }
  return nuevas;
}

/** Avisos leves: no se frena, porque cambiar el nombre o borrar una página puede ser a propósito. */
export function avisosDeRedirecciones(pares: Par[], puestas: boolean): Aviso[] {
  return pares.map((p) =>
    p.a
      ? {
          grave: false,
          donde: `Página «${p.de}»`,
          que: `ahora está en «${p.a}»: los enlaces a la dirección vieja que ya se compartieron (redes, WhatsApp, Google) darían error`,
          hacer: puestas ? "nada: ya se ha añadido una redirección de la dirección vieja a la nueva" : `pide a Marcos que redirija «${p.de}» a «${p.a}» (en «_redirects»: «${p.de} ${p.a} 301»), o vuelve a dejar el nombre como estaba`,
        }
      : { grave: false, donde: `Página «${p.de}»`, que: "ya no existe: los enlaces que se compartieron a ella darán error", hacer: "si se borró sin querer, recupérala; si no, no hace falta nada" },
  );
}
