// Errores que nadie ha apuntado en una lista (23-12). Las reglas de despistes.ts conocen errores concretos, y con otros
// que no conocían fallaban en 7 de cada 10. Aquí se compara lo recién escrito con el resto de la web: una palabra casi
// igual que otra que la web usa mucho («tamplate» y «template»), un signo que la web no usa nunca («\n», «{{nombre}}»),
// una palabrita repetida («de de») o un enlace a medio escribir. Vale para cualquier idioma y no necesita diccionario.
// Se probó con correcciones de verdad: textos que alguien publicó mal en su web y arregló después. Solo avisa.
import type { Aviso } from "./comprobaciones.js";
import { conoce, palabrasDe, sinCodigo, soloTexto } from "./ortografia.js";

/** Fuera los ejemplos de programación: ahí todo es raro a propósito. */
export const sinEjemplos = (t: string) => t.replace(/```[\s\S]*?(?:```|$)|`[^`\n]*`|<(pre|code|script|style)\b[\s\S]*?<\/\1>|\$\$[\s\S]*?\$\$|\{%[\s\S]*?%\}/gi, " ");

// «(la carta)[https://…]», «[la carta]((https://…», «[la carta](://…», «[la carta](https://… y ya», «[la carta]()»
const ENLACES_A_MEDIAS = [
  /\([^()\n]{2,80}\)\[(?:https?:|\/)[^\]\n]*\]/,
  /\[[^[\]\n]{1,200}\]\(\s*\([^\s)]*/,
  /\[[^[\]\n]{1,200}\]\((?::?\/\/|https?:(?!\/\/)|https?:\/\/https?:)[^\s)]*/,
  /\[[^[\]\n]{1,200}\]\(https?:\/\/[^\s()]+[ \t]+(?!["'(])[^\s)]+/,
  /\[[^[\]\n]{1,200}\]\(\s*\)/,
  /\[[^[\]\n]{1,200}\][ \t]+\(https?:[^\s)]*\)/,
];
const DOS_VECES = /(?<![\p{L}\d'’-])(the|a|an|to|of|in|is|and|for|with|it|we|de|la|el|los|las|en|que|con|por|para|un|una|y|del|al|se|su)(?: +\1(?![\p{L}\d'’-]))+/giu; // tres o más es una canción («la la la»)
/** Restos de un programa, por clases: si la web ya usa esa clase de signos (una de informática, o con fórmulas), es normal en ella. */
const SIGNOS_RAROS = [/\\[a-z"]/, /\{(?!:)\{?[^{}\n]{0,40}\}\}?/, /\p{L}*%[0-9A-F]{2}[\p{L}%]/u, /=[0-9A-F]{2}=[0-9A-F]{2}/, /#(?:REF|VALUE|VALOR|NAME|NOMBRE|N\/A|DIV\/0|¡[A-ZÑ/0]+)[!?]?(?!\p{L})/u, /\[object Object\]/];

/**
 * ¿Es la misma palabra con dos letras bailadas («langauge») o una doble que sobra o falta («personnal»)? Otras
 * diferencias no cuentan: en 3.557 textos ya publicados, «contacts» y «contracts» o «playing» y «paying» eran dos
 * palabras bien escritas. Tampoco el principio ni el final: ahí van los plurales y los verbos.
 */
export function casiIgual(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  if (a.length === b.length && [...a].sort().join("") !== [...b].sort().join("")) return false;
  let i = 0, j = 0;
  while (i < a.length && a[i] === b[i]) i++;
  while (j < Math.min(a.length, b.length) - i && a.at(-1 - j) === b.at(-1 - j)) j++;
  if (i < 1 || j < 2) return false;
  const [x, y] = [a.slice(i, a.length - j), b.slice(i, b.length - j)];
  const doble = x + y; // la letra que sobra o falta
  return (doble.length === 1 && a[i - 1] === doble) || (x.length === 2 && x[0] === y[1] && x[1] === y[0]);
}

/** Con dos veces puede ser casualidad (o la misma falta repetida). */
const MINIMO = 3;
const DE_TEXTO = new Set(["string", "text", "rich-text", "markdown"]);

/** `webPublicada`: todo el texto de los datos tal como están publicados. */
export function avisosDeCosasRaras(cambios: { etiqueta: string; antes: unknown; despues: unknown; def?: { type?: string } }[], webPublicada: string): Aviso[] {
  let veces: Map<string, number> | undefined; // cuántas veces usa la web cada palabra
  return cambios.flatMap((c) => {
    if (c.def?.type && !DE_TEXTO.has(c.def.type)) return [];
    const suyo = [c.antes].flat().filter((t) => typeof t === "string").join("\n");
    const texto = sinEjemplos([c.despues].flat().filter((t) => typeof t === "string").join("\n"));
    if (!texto.trim()) return [];
    const nuevo = (re: RegExp) => {
      const m = texto.match(re)?.[0];
      return m && !suyo.includes(m) ? m.replace(/\s+/g, " ").slice(0, 60) : undefined;
    };
    const di = (que: string, hacer: string): Aviso[] => [{ grave: false, donde: c.etiqueta, que, hacer }];
    const enlace = ENLACES_A_MEDIAS.map(nuevo).find(Boolean);
    if (enlace) return di(`hay un enlace mal escrito y no va a funcionar: «${enlace}»`, "borra ese trozo, selecciona la palabra y ponle el enlace con el botón del panel");
    const sinUrl = texto.replace(/\S*[/@]\S*/g, " ");
    const signo = SIGNOS_RAROS.filter((re) => !re.test(suyo) && !re.test(webPublicada)).map((re) => sinUrl.match(re)?.[0]).find(Boolean);
    if (signo) return di(`lleva unos signos que parecen restos de un programa: «${signo}»`, "vuelve a escribir ese trozo a mano");
    const dos = [...texto.matchAll(DOS_VECES)].find((m) => {
      const [una, otra, ...mas] = m[0].split(/ +/);
      // «a A Coruña», «de De la Vega», «Plan A a partir de hoy»: con mayúscula en medio de la frase es un nombre
      const nombre = /^\p{Lu}/u.test(otra) || (/^\p{Lu}/u.test(una) && !/(?:^|[.:!?¿¡\n"«(])\s*$/.test(texto.slice(0, m.index)));
      return !mas.length && !nombre && !suyo.includes(m[0]);
    })?.[0];
    if (dos) return di(`hay una palabra repetida: «${dos}»`, "borra una de las dos");

    if (!veces) {
      veces = new Map();
      for (const p of palabrasDe(soloTexto(sinEjemplos(webPublicada)).toLowerCase())) veces.set(p, (veces.get(p) ?? 0) + 1);
    }
    const mias = new Set(palabrasDe(suyo.toLowerCase()));
    for (const p of new Set(palabrasDe(sinCodigo(texto)).filter((x) => x.length >= 7 && !/\p{Lu}/u.test(x.slice(1))).map((x) => x.toLowerCase()))) {
      if (mias.has(p) || veces.has(p) || conoce(p)) continue;
      const buena = [...veces].filter(([q, n]) => n >= MINIMO && casiIgual(p, q)).sort((x, y) => y[1] - x[1])[0];
      if (buena) return di(`«${p}» no sale en ningún otro sitio de la web, y «${buena[0]}» sale ${buena[1]} veces: ¿está bien escrita?`, "si es una falta, corrígela; si se escribe así, no hace falta nada");
    }
    return [];
  });
}
