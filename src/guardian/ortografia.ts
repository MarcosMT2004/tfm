// Faltas de ortografía en lo que el cliente acaba de escribir (ronda 7, idea 2). Sin IA y sin internet: con el
// diccionario español libre de LibreOffice (paquete «dictionary-es»). Aviso leve, nunca frena.
//
// Lo importante es no molestar: un aviso falso hace que el cliente deje de leer los buenos. Por eso solo se
// avisa de una palabra si (1) es nueva: no estaba en el campo ni en ninguna parte de la web, (2) no parece un
// nombre propio, unas siglas ni un enlace, (3) no está en el diccionario y (4) hay una palabra casi igual que
// sí está. Si no se parece a nada, seguramente es una palabra del oficio o de otro idioma, y se calla.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import type { Aviso } from "./comprobaciones.js";

/** Una terminación o un comienzo que se puede poner a una palabra: «casa» + «s», «anti» + «robo». */
interface Regla {
  marca: string; // solo se puede poner a las palabras que llevan esta marca en el diccionario
  quita: string; // letras que se quitan de la palabra antes de poner las nuevas («publicar» − «r»)
  condicion: RegExp; // cómo tiene que ser la palabra («que acabe en vocal»)
  despues: string; // marcas de la palabra que sale: «publicación» admite a su vez el plural
}
interface Diccionario {
  palabras: Map<string, string>; // palabra → sus marcas
  finales: Map<string, Regla[]>; // «ción» → reglas que la ponen
  comienzos: Map<string, Regla[]>;
  finalMasLargo: number;
}

let cargado: Diccionario | undefined;
/** Lee el diccionario (formato Hunspell: .dic con las palabras y .aff con las reglas). Una vez, unos 100 ms. */
function diccionario(): Diccionario {
  if (cargado) return cargado;
  const carpeta = dirname(createRequire(import.meta.url).resolve("dictionary-es"));
  const palabras = new Map<string, string>();
  for (const linea of readFileSync(join(carpeta, "index.dic"), "utf-8").split("\n").slice(1)) {
    const [palabra, marcas = ""] = linea.trim().split("/");
    if (palabra) palabras.set(palabra, (palabras.get(palabra) ?? "") + marcas);
  }
  const finales = new Map<string, Regla[]>(), comienzos = new Map<string, Regla[]>();
  for (const linea of readFileSync(join(carpeta, "index.aff"), "utf-8").split("\n")) {
    // «SFX A r ción/S ar»: a las palabras con la marca A que acaban en «ar», se les quita «r» y se pone «ción»
    const [tipo, marca, quita, pone, cond] = linea.trim().split(/\s+/);
    if ((tipo !== "SFX" && tipo !== "PFX") || cond === undefined) continue;
    const [letras, despues = ""] = pone.split("/");
    const mapa = tipo === "SFX" ? finales : comienzos;
    const clave = letras === "0" ? "" : letras;
    const regla = { marca, quita: quita === "0" ? "" : quita, condicion: new RegExp(tipo === "SFX" ? `${cond}$` : `^${cond}`), despues };
    mapa.set(clave, [...(mapa.get(clave) ?? []), regla]);
  }
  return (cargado = { palabras, finales, comienzos, finalMasLargo: Math.max(...[...finales.keys()].map((k) => k.length)) });
}

/**
 * ¿Se puede formar `palabra` con el diccionario, y lleva esas `marcas`? Se quita una terminación posible y se
 * mira lo que queda; hasta dos veces («publicaciones» → «publicación» → «publicar»).
 */
function seForma(palabra: string, marcas: string, veces = 2): boolean {
  const d = diccionario();
  const suyas = d.palabras.get(palabra);
  if (suyas !== undefined && [...marcas].every((m) => suyas.includes(m))) return true;
  if (!veces) return false;
  for (let n = 0; n <= Math.min(d.finalMasLargo, palabra.length - 1); n++)
    for (const r of d.finales.get(palabra.slice(palabra.length - n)) ?? []) {
      const base = palabra.slice(0, palabra.length - n) + r.quita;
      // las marcas que se piden las puede dar la terminación; las que no, tienen que venir de la palabra base
      const faltan = [...marcas].filter((m) => !r.despues.includes(m)).join("");
      if (r.condicion.test(base) && seForma(base, faltan + r.marca, veces - 1)) return true;
    }
  return false;
}

/**
 * Palabras de cualquier carta que el diccionario no trae y se parecen a otra que sí («ajillo», «bajillo»). Salen de
 * pasar 161 palabras de bar y restaurante: avisaba de 16, y un aviso falso cada semana hace que se dejen de leer.
 */
const DE_CARTA = new Set("ajillo boletus carrillera carrilleras lechazo lechazos salpicón escalivada mahonesa burrata foie rúcula quinoa tartar risotto risottos canelón canelones albariño".split(" "));

/** ¿Está bien escrita? Vale tal cual, en minúsculas o con un comienzo como «des», «re» o «anti». */
export function conoce(palabra: string): boolean {
  if (DE_CARTA.has(palabra.toLowerCase())) return true;
  for (const p of new Set([palabra, palabra.toLowerCase()])) {
    if (seForma(p, "")) return true;
    for (let n = 1; n < p.length - 2; n++)
      for (const r of diccionario().comienzos.get(p.slice(0, n)) ?? []) {
        const base = r.quita + p.slice(n);
        if (r.condicion.test(base) && seForma(base, r.marca)) return true;
      }
  }
  return false;
}

/**
 * Sin tilde existen, pero son formas de verbos que casi nadie escribe en una web («yo numero», «él pagina»):
 * lo normal es que falte la tilde. Se quedan fuera las dudosas de verdad («publico», «práctica»).
 */
const FALTA_LA_TILDE = new Set("articulo numero pagina paginas ultimo ultima ultimas titulo catalogo deposito credito medico vehiculo circulo".split(" "));

const TILDES: Record<string, string> = { a: "á", e: "é", i: "í", o: "ó", u: "úü", n: "ñ", á: "a", é: "e", í: "i", ó: "o", ú: "u" };
// lo que más se confunde al escribir en español porque suena igual o casi
const CONFUSIONES: [string, string][] = [["b", "v"], ["v", "b"], ["ll", "y"], ["y", "ll"], ["g", "j"], ["j", "g"], ["c", "z"], ["z", "c"], ["c", "s"], ["s", "c"], ["s", "z"], ["z", "s"], ["s", "x"], ["x", "s"], ["h", ""], ["", "h"], ["m", "n"], ["n", "m"], ["r", "rr"], ["rr", "r"], ["qu", "k"], ["k", "qu"]];
const LETRAS = "aeiosnrldtcumpbghvyqfjzxñáéíóúk";

/** La palabra bien escrita que más se parece (una sola letra de diferencia), o undefined si no hay ninguna. */
export function corregir(palabra: string): string | undefined {
  const p = palabra.toLowerCase();
  const cambiar = (i: number, cuantas: number, por: string) => p.slice(0, i) + por + p.slice(i + cuantas);
  const sitios = [...p].map((_, i) => i);
  // por orden: la tilde, lo que suena igual, dos letras bailadas, y una letra que falta, sobra o es otra
  const intentos: (() => string[])[] = [
    () => sitios.flatMap((i) => [...(TILDES[p[i]] ?? "")].map((t) => cambiar(i, 1, t))),
    () => CONFUSIONES.flatMap(([de, a]) => [...sitios, p.length].filter((i) => p.startsWith(de, i)).map((i) => cambiar(i, de.length, a))),
    () => sitios.slice(1).map((i) => cambiar(i - 1, 2, p[i] + p[i - 1])),
    () => [...sitios, p.length].flatMap((i) => [...LETRAS].map((l) => cambiar(i, 0, l))),
    () => sitios.map((i) => cambiar(i, 1, "")),
    () => sitios.flatMap((i) => [...LETRAS].map((l) => cambiar(i, 1, l))),
  ];
  // «Ruidera» no es «Huidera»: con mayúscula puede ser un nombre, y cambiarle una letra cualquiera es adivinar
  const conMayuscula = palabra[0] !== p[0];
  if (conMayuscula) intentos.pop();
  for (const intento of intentos) {
    const buena = intento().find((x) => x !== p && conoce(x));
    if (buena) return conMayuscula ? buena[0].toUpperCase() + buena.slice(1) : buena;
  }
  return undefined;
}

export const palabrasDe = (texto: string) => texto.match(/\p{L}+/gu) ?? [];
/** Fuera enlaces, correos, etiquetas, archivos y código: no se escriben con las reglas de ortografía. */
export const sinCodigo = (texto: string) => texto.replace(/<[^>]*>|\S*[/@#_\d\\]\S*|\S+\.\p{L}{2,}\S*/gu, " · ");
/** Los campos del panel donde se escribe texto normal (no fechas, fotos, opciones ni código). */
const DE_TEXTO = new Set(["string", "text", "rich-text"]);
/** … y los que, aun siendo texto, no lee nadie: el ancla de la página, una dirección, un código. */
const TECNICO = /^(id|ancla|slug|url|enlace|link|codigo|clase)($|_)/i;

/** ¿La web está en español? La mayoría de sus palabras (de 4 letras o más) están en el diccionario. */
function enEspanol(texto: string): boolean {
  const muestra = [...new Set(palabrasDe(texto).filter((p) => p.length >= 4))].slice(0, 400);
  return muestra.length > 0 && muestra.filter(conoce).length / muestra.length > 0.6;
}

/** El texto de los archivos de datos, sin los nombres internos de los campos («"edicion":», «titulo:»). */
export const soloTexto = (datos: string) => sinCodigo(datos.replace(/\\n/g, "\n").replace(/"[\w-]+"\s*:|^[ \t-]*[\w-]+:/gm, " "));

/** `webPublicada`: todo el texto de la web tal como está publicada; sus palabras se dan por buenas. */
export function avisosDeOrtografia(cambios: { etiqueta: string; antes: unknown; despues: unknown; def?: { type?: string; name?: string } }[], webPublicada: string): Aviso[] {
  const avisos: Aviso[] = [];
  let publicadas: Set<string> | undefined;
  for (const c of cambios) {
    if ((c.def?.type && !DE_TEXTO.has(c.def.type)) || TECNICO.test(c.def?.name ?? "")) continue;
    const texto = sinCodigo([c.despues].flat().filter((t) => typeof t === "string").join("\n"));
    const antes = new Set(palabrasDe(JSON.stringify(c.antes ?? "").toLowerCase()));
    const nombres = new Set([...texto.matchAll(/[^\s.!?¡¿:«"]\s+(\p{Lu}\p{L}+)/gu)].map((m) => m[1])); // con mayúscula en medio de la frase
    const faltas = new Map<string, string>();
    for (const m of texto.matchAll(/\p{L}+/gu)) {
      const p = m[0];
      if (p.length < 4 || antes.has(p.toLowerCase())) continue;
      if (/[^a-zñáéíóúü]/i.test(p)) continue; // «crème», «Søn»: lleva letras que el español no tiene, es de otro idioma
      // con mayúscula solo se mira si empieza la frase; en medio es un nombre propio
      const empieza = /(^|[.!?¡¿:\n«"])\s*$/.test(texto.slice(0, m.index));
      if (/\p{Lu}/u.test(p.slice(1)) || (/^\p{Lu}/u.test(p) && (!empieza || nombres.has(p)))) continue;
      if (conoce(p) && !FALTA_LA_TILDE.has(p.toLowerCase())) continue;
      if (!publicadas) {
        const web = soloTexto(webPublicada);
        if (!enEspanol(web)) return [];
        publicadas = new Set(palabrasDe(web.toLowerCase()));
      }
      if (publicadas.has(p.toLowerCase())) continue;
      const buena = corregir(p);
      if (buena) faltas.set(p, buena);
    }
    if (!faltas.size) continue;
    const lista = [...faltas].slice(0, 5).map(([mal, bien]) => `«${mal}» (¿querías poner «${bien}»?)`);
    avisos.push({
      grave: false,
      donde: c.etiqueta,
      que: `puede que haya ${faltas.size === 1 ? "una falta" : "faltas"} de ortografía: ${lista.join(", ")}`,
      hacer: "corrígelo en el panel y guarda otra vez; si está bien escrito así, no hace falta hacer nada",
    });
  }
  return avisos;
}
