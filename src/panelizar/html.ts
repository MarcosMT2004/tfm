// Un lector de HTML pequeño, para saber dónde empieza y dónde acaba cada cosa en el archivo original. No hace
// falta uno completo: si algo no lo entiende, esa parte se queda como estaba, y al final se comprueba que la web
// sale igual (igualesParaElNavegador).

export interface Nodo {
  tag: string;
  atributos: Record<string, string>;
  inicio: number; // donde empieza «<p …>»
  dentro: number; // donde acaba «<p …>»
  finDentro: number; // donde empieza «</p>»
  fin: number;
  hijos: Nodo[];
}

const SIN_CIERRE = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
const CRUDO = new Set(["script", "style", "textarea", "title", "noscript", "template", "svg", "iframe", "math"]);
const BLOQUE = /^(address|article|aside|blockquote|div|dl|fieldset|figure|footer|form|h[1-6]|header|hr|main|nav|ol|p|pre|section|table|ul)$/;
/** Lo que se cierra solo al abrir otra cosa: «<li>uno<li>dos». */
const cierraSolo = (abierto: string, nuevo: string) =>
  (abierto === "p" && BLOQUE.test(nuevo)) || (abierto === nuevo && /^(li|tr|td|th|option)$/.test(nuevo)) || (/^d[td]$/.test(abierto) && /^d[td]$/.test(nuevo)) || (/^t[dh]$/.test(abierto) && /^(t[dhr]|tbody)$/.test(nuevo));

const ETIQUETA = /<!--[\s\S]*?-->|<![^>]*>|<(\/?)([a-zA-Z][\w:-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/g;

export function leerAtributos(t: string): Record<string, string> {
  const a: Record<string, string> = {};
  for (const m of t.matchAll(/([^\s=/"'>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) a[m[1].toLowerCase()] ??= descifrar(m[2] ?? m[3] ?? m[4] ?? "");
  return a;
}

export function arbol(html: string): Nodo {
  const raiz: Nodo = { tag: "", atributos: {}, inicio: 0, dentro: 0, finDentro: html.length, fin: html.length, hijos: [] };
  const pila = [raiz];
  const cerrar = (donde: number, fin = donde) => Object.assign(pila.pop()!, { finDentro: donde, fin });
  ETIQUETA.lastIndex = 0;
  for (let m; (m = ETIQUETA.exec(html)); ) {
    const [todo, cierre, nombre, resto] = m;
    if (!nombre) continue; // comentario o doctype
    const tag = nombre.toLowerCase();
    if (cierre) {
      const i = pila.findLastIndex((n) => n.tag === tag);
      if (i < 1) continue;
      while (pila.length - 1 > i) cerrar(m.index);
      cerrar(m.index, m.index + todo.length);
      continue;
    }
    while (cierraSolo(pila.at(-1)!.tag, tag)) cerrar(m.index);
    const dentro = m.index + todo.length;
    const n: Nodo = { tag, atributos: leerAtributos(resto), inicio: m.index, dentro, finDentro: dentro, fin: dentro, hijos: [] };
    pila.at(-1)!.hijos.push(n);
    if (SIN_CIERRE.has(tag) || (resto.endsWith("/") && tag !== "p" && tag !== "div")) continue;
    if (CRUDO.has(tag)) {
      // lo de dentro no se mira: puede llevar «<» que no son etiquetas
      const c = new RegExp(`</${tag}\\s*>`, "gi");
      c.lastIndex = dentro;
      const f = c.exec(html);
      n.finDentro = f ? f.index : html.length;
      n.fin = f ? f.index + f[0].length : html.length;
      ETIQUETA.lastIndex = n.fin;
      continue;
    }
    pila.push(n);
  }
  while (pila.length > 1) cerrar(html.length);
  return raiz;
}

const NOMBRES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0", copy: "©", reg: "®", trade: "™", euro: "€", hellip: "…", mdash: "—", ndash: "–", laquo: "«", raquo: "»", ldquo: "“", rdquo: "”", lsquo: "‘", rsquo: "’", middot: "·", bull: "•", iexcl: "¡", iquest: "¿", ordm: "º", ordf: "ª", deg: "°", times: "×", rarr: "→", larr: "←", aacute: "á", eacute: "é", iacute: "í", oacute: "ó", uacute: "ú", ntilde: "ñ", uuml: "ü", ccedil: "ç", Aacute: "Á", Eacute: "É", Iacute: "Í", Oacute: "Ó", Uacute: "Ú", Ntilde: "Ñ" };
/** La letra de un código («243» → «ó»), o undefined si no existe ninguna con ese número. */
const letra = (n: number) => (n <= 0x10ffff ? String.fromCodePoint(n) : undefined);
/** «&amp;» → «&». Lo que no conoce lo deja igual. */
export const descifrar = (t: string) =>
  t.replace(/&(?:#(\d+)|#x([0-9a-f]+)|(\w+));/gi, (todo, d, h, n) => (d ? letra(+d) : h ? letra(parseInt(h, 16)) : NOMBRES[n]) ?? todo);

/** ¿Verá lo mismo el navegador? Da igual «&eacute;» que «é», o un salto de línea que un espacio. */
export function igualesParaElNavegador(a: string, b: string): boolean {
  const claro = (h: string) => descifrar(h.replace(/<br\s*\/?>/gi, "<br>")).replace(/[ \t\r\n]+/g, " ").replace(/\s*<br>\s*/g, "<br>");
  return claro(a) === claro(b);
}
