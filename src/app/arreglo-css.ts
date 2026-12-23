// Ronda 5, mejora 3: arreglar con un clic lo que el panel no puede impedir.
//
// Cuando algo se sale de la pantalla, «localizar» (src/cliente-torpe/localizar.ts) ya prueba en el
// navegador arreglos de una línea y apunta cuál funciona: «con «overflow-wrap: anywhere;» en a.link deja
// de salirse». Aquí se juntan todos los de una web y se proponen en su hoja de estilos con una pull
// request. Como siempre, la app no cambia la web: Marcos lo revisa y lo acepta en GitHub.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";

const LINEA = /con «([\w-]+): ([^;»]+);» en ([^«»\n]+?) deja de salirse/g;

/**
 * Los arreglos de todas las pasadas de una web, por «propiedad: valor». Las pasadas de «tierra» son «tierra» y
 * «tierra-…», menos las de otra web que empiece igual («tierra-llana»): por eso hace falta `webs`, las carpetas de todas.
 */
export function arreglosLocalizados(resultados: string, webs: string[] = []): Record<string, string[]> {
  const salida: Record<string, string[]> = {};
  const padre = dirname(resultados);
  if (!existsSync(padre)) return salida;
  const suya = (c: string, web: string) => c === web || c.startsWith(`${web}-`);
  const esta = basename(resultados);
  const parecidas = webs.map((w) => basename(w)).filter((w) => w !== esta && suya(w, esta));
  for (const carpeta of readdirSync(padre).filter((c) => suya(c, esta) && !parecidas.some((w) => suya(c, w))).sort())
    for (const f of ["informe.md", "resultados.json"]) {
      const ruta = join(padre, carpeta, f);
      if (!existsSync(ruta)) continue;
      for (const [, prop, valor, selector] of readFileSync(ruta, "utf-8").matchAll(LINEA)) {
        const lista = (salida[`${prop}: ${valor}`] ??= []);
        if (!lista.includes(selector.trim())) lista.push(selector.trim());
      }
    }
  return salida;
}

/** El trozo de CSS que se añade al final de la hoja de estilos. */
export function bloqueCss(arreglos: Record<string, string[]>, dia: string): string {
  const reglas = Object.entries(arreglos).map(([decl, selectores]) => `${selectores.join(",\n")} { ${decl}; }`);
  return `\n/* Guardián (${dia}): que lo que escriba el cliente no se salga de la pantalla.\n   Cada línea la encontró el Cliente Torpe probando en una copia de la web. */\n${reglas.join("\n")}\n`;
}

/** La hoja de estilos propia de la portada donde se añade: la primera que no es de fuentes ni de fuera. */
export function hojaPrincipal(indexHtml: string): string | undefined {
  for (const [etiqueta] of indexHtml.matchAll(/<link[^>]*>/g)) {
    if (!/rel=["']?stylesheet/.test(etiqueta)) continue;
    const href = etiqueta.match(/href=["']([^"']+)["']/)?.[1];
    if (!href || /^(https?:)?\/\//.test(href) || /fuente|font/i.test(href)) continue;
    return href.replace(/^\//, "").replace(/\?.*$/, "");
  }
  return undefined;
}
