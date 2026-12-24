// Idea 3 (segunda ronda): si el cliente cambia el nombre de una página (renombra una entrada o cambia su
// «slug»), la dirección vieja deja de existir y los enlaces que ya compartió (Instagram, WhatsApp, Google)
// dan error 404. El Guardián compara las páginas generadas antes y después:
//   - una página que desaparece y otra nueva con casi el mismo texto → cambio de nombre: se redirige
//   - una página que desaparece sin otra parecida → borrada: se avisa
// La redirección se escribe en «_redirects» (Netlify y Cloudflare) o, en GitHub Pages, como una página
// mínima en la dirección vieja que lleva a la nueva.
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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

/** Parecido entre dos textos: palabras en común / palabras en total (de 0 a 1), sin contar las de «fuera». */
function parecido(a: string, b: string, fuera = new Set<string>()): number {
  const sin = (t: string) => new Set([...palabras(t)].filter((p) => !fuera.has(p)));
  const x = sin(a), y = sin(b);
  const comunes = [...x].filter((p) => y.has(p)).length;
  return comunes / (x.size + y.size - comunes || 1);
}

const MOVIDA = "Esta página está ahora en";
export const PARECIDO_MINIMO = 0.5;

/**
 * Páginas que ya no están, con la nueva que más se le parece si se parece lo bastante. Cada página nueva
 * se empareja con una sola vieja: se van tomando las parejas de más a menos parecidas (si no, al borrar
 * una página y renombrar otra, las dos «irían» a la misma, porque el menú y el pie se parecen siempre).
 */
export function emparejar(antes: Map<string, string>, despues: Map<string, string>): Par[] {
  // las que puso el Guardián para llevar a otra dirección no son páginas
  [antes, despues] = [antes, despues].map((m) => new Map([...m].filter(([, texto]) => !texto.includes(MOVIDA))));
  const nuevas = [...despues.keys()].filter((p) => !antes.has(p));
  // lo que sale en todas las páginas (menú, pie) no dice nada: con 3 páginas o más, se quita
  const todas = [...new Map([...antes, ...despues]).values()].map(palabras);
  const fuera = todas.length >= 3 ? new Set([...todas[0]].filter((p) => todas.every((t) => t.has(p)))) : new Set<string>();
  const idas = [...antes.keys()].filter((p) => !despues.has(p) && !/(^|\/)404(\.html|\/index\.html)$/.test(p));
  const parejas = idas
    .flatMap((v) => nuevas.map((n) => ({ v, n, s: parecido(antes.get(v)!, despues.get(n)!, fuera) })))
    .filter((x) => x.s >= PARECIDO_MINIMO)
    .sort((a, b) => b.s - a.s);
  const destino = new Map<string, string>();
  const usadas = new Set<string>();
  for (const { v, n } of parejas) {
    if (destino.has(v) || usadas.has(n)) continue;
    destino.set(v, n);
    usadas.add(n);
  }
  return idas.map((v) => ({ de: urlDePagina(v), a: destino.has(v) ? urlDePagina(destino.get(v)!) : undefined }));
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
    const donde = (url: string) => archivo + (url.endsWith("/") ? url.slice(1) + "index.html" : url.slice(1));
    for (const p of pares.filter((x) => x.a)) {
      const vuelta = join(carpeta, donde(p.a!)); // la página vuelve a su dirección de antes: sobra lo que llevaba a la otra
      if (existsSync(vuelta) && readFileSync(vuelta, "utf-8").includes(MOVIDA)) rmSync(vuelta);
      const rel = donde(p.de);
      if (existsSync(join(carpeta, rel))) continue;
      mkdirSync(dirname(join(carpeta, rel)), { recursive: true });
      // enlace relativo a la página nueva: así funciona aunque la web viva en una subcarpeta
      const desde = p.de.endsWith("/") ? p.de.slice(0, -1) || "/" : posix.dirname(p.de);
      const url = encodeURI((posix.relative(desde, p.a!) || ".") + (p.a!.endsWith("/") ? "/" : ""));
      writeFileSync(join(carpeta, rel), `<!doctype html>\n<meta charset="utf-8">\n<title>Esta página ha cambiado de dirección</title>\n<meta http-equiv="refresh" content="0; url=${url}">\n<link rel="canonical" href="${url}">\n<p>${MOVIDA} <a href="${url}">${p.a}</a>.</p>\n`);
      hechas.push(rel);
    }
    return hechas;
  }
  const ruta = join(carpeta, archivo);
  let hay = existsSync(ruta) ? readFileSync(ruta, "utf-8") : "";
  // si una página vuelve a su dirección de antes (se deshace el cambio de nombre), la redirección que salía de ella
  // sobra: con las dos, el navegador iría de una a otra sin parar
  const vuelven = new Set(pares.filter((p) => p.a).map((p) => encodeURI(p.a!)));
  const quedan = hay.split("\n").filter((l) => !vuelven.has(l.trim().split(/\s+/)[0])).join("\n");
  if (quedan !== hay) writeFileSync(ruta, (hay = quedan));
  const yaEstan = new Set(hay.split("\n").map((l) => l.trim().split(/\s+/)[0]));
  // en «_redirects» el espacio separa las dos direcciones: las de un nombre con espacios van como «mi%20página»
  const nuevas = pares.filter((p) => p.a && !yaEstan.has(encodeURI(p.de))).map((p) => `${encodeURI(p.de)} ${encodeURI(p.a!)} 301`);
  if (nuevas.length) {
    mkdirSync(dirname(ruta), { recursive: true });
    appendFileSync(ruta, (hay && !hay.endsWith("\n") ? "\n" : "") + nuevas.join("\n") + "\n");
  }
  return nuevas;
}

/** Si el cliente ha borrado una entrada (el panel ya le pide confirmarlo) y desaparece su página, es lo que quería: no se
 * le avisa de lo que acaba de hacer. Si desaparecen más páginas que entradas ha borrado, sí.
 * «deLista»: la página enlazaba a otra que también desaparece (la de una etiqueta que solo tenía esa entrada). Se va con
 * ella y no cuenta. */
export function sinLasQueBorro(pares: Par[], borradas: number, deLista: (de: string) => boolean = () => false): Par[] {
  if (borradas) pares = pares.filter((p) => p.a || !deLista(p.de));
  const sinPagina = pares.filter((p) => !p.a).length;
  return sinPagina <= borradas ? pares.filter((p) => p.a) : pares;
}

/** Avisos leves: no se frena, porque cambiar el nombre o borrar una página puede ser a propósito.
 * «seBorroAlgo»: el cliente ha borrado alguna entrada. Si no, que desaparezca una página es raro (en Ajat,
 * guardar la página legal le quitaba el dato oculto «draft: false» y la página dejaba de salir). */
export function avisosDeRedirecciones(pares: Par[], puestas: boolean, seBorroAlgo = true): Aviso[] {
  return pares.map((p) =>
    p.a
      ? {
          grave: false,
          donde: `Página «${p.de}»`,
          que: `ahora está en «${p.a}»: los enlaces a la dirección vieja que ya se compartieron (redes, WhatsApp, Google) darían error`,
          hacer: puestas ? "nada: ya se ha añadido una redirección de la dirección vieja a la nueva" : `pide a quien te lleva la web que redirija «${p.de}» a «${p.a}» (en «_redirects»: «${p.de} ${p.a} 301»), o vuelve a dejar el nombre como estaba`,
        }
      : seBorroAlgo
        ? { grave: false, donde: `Página «${p.de}»`, que: "ya no existe: los enlaces que se compartieron a ella darán error", hacer: "si se borró sin querer, recupérala; si no, no hace falta nada" }
        : { grave: false, donde: `Página «${p.de}»`, que: "ha desaparecido de la web aunque no has borrado nada", hacer: "mira si el cambio la ha ocultado sin querer (por ejemplo, marcada como borrador o con una fecha futura); si no lo ves, avisa a quien te lleva la web" },
  );
}
