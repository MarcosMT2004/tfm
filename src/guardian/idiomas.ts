// Idea 7 de la tercera ronda: idiomas desincronizados. En una web en español, valenciano e inglés, el
// cliente cambia el horario o el precio en un idioma y en los demás se queda el viejo: no se rompe nada,
// pero la web se contradice. El Guardián mira los DATOS (horas, precios, fechas, teléfonos, números), que
// son iguales en todos los idiomas, y avisa si el dato viejo sigue en otra versión. Sin traducir nada.
import type { Aviso } from "./comprobaciones.js";
import type { ArchivoDeDatos } from "./cambios.js";
import type { CampoPanel } from "../cliente-torpe/panel.js";

/** Otra versión de un archivo: dónde está, cómo se llama en el panel y cómo pasar una ruta de uno a otro
 * (quitar el principio de la ruta de este archivo y poner el del otro: ["site"] si va dentro de un bloque). */
export interface Gemelo {
  archivo: string;
  etiqueta: string;
  quitar: (string | number)[];
  poner: (string | number)[];
}

/** Dónde están, dentro de los campos de un archivo, unos campos iguales a «buscados» (ruta), si están. */
function dondeEstan(campos: CampoPanel[], buscados: string, ruta: string[] = []): string[] | undefined {
  if (JSON.stringify(campos) === buscados) return ruta;
  for (const c of campos) if (c.type === "object" && !c.list && c.fields) {
    const r = dondeEstan(c.fields, buscados, [...ruta, c.name]);
    if (r) return r;
  }
  return undefined;
}

const IDIOMAS = ["es", "en", "ca", "va", "fr", "de", "it", "pt", "eu", "gl"];
const NOMBRES = /espa[nñ]ol|castellano|spanish|english|ingl[eé]s|valenci[aà]|catal[aà]|franc[eé]s|fran[cç]ais|french|deutsch|german|alem[aá]n|italian|portugu|euskera|gal[ei]go|gallego/i;

/** ¿Dice de qué idioma es? En la ruta («en/web.json», «web-en.json») o en su nombre del panel («Contenido (EN)», «Inglés»). */
function diceIdioma(a: ArchivoDeDatos): boolean {
  const enLaRuta = a.archivo.replace(/\.\w+$/, "").split("/").some((p) => IDIOMAS.includes(p) || IDIOMAS.includes(/[-_.]([a-z]{2})$/i.exec(p)?.[1].toLowerCase() ?? ""));
  return enLaRuta || NOMBRES.test(a.etiqueta) || IDIOMAS.includes(/(?:^|[(\s·-])([A-Z]{2})\)?$/.exec(a.etiqueta)?.[1].toLowerCase() ?? "");
}

/**
 * Archivos del panel que son el mismo contenido en otro idioma aunque no lo diga su nombre: tienen los
 * mismos campos (en un .pages.yml suele ser un ancla YAML repetida), tal cual o dentro de un bloque.
 * Al menos uno tiene que decir de qué idioma es: dos páginas sueltas («El premio», «La fundación») también tienen
 * los mismos campos (webs nuevas, 23-12).
 * Solo «type: file»: las entradas de una colección tienen todas los mismos campos y no son traducciones.
 */
export function gemelosDelPanel(archivos: ArchivoDeDatos[]): Map<string, Gemelo[]> {
  const sueltos = archivos.filter((a) => !/«/.test(a.etiqueta));
  const salida = new Map<string, Gemelo[]>();
  const anadir = (de: string, g: Gemelo) => salida.set(de, [...(salida.get(de) ?? []), g]);
  for (const a of sueltos)
    for (const b of sueltos) {
      if (a === b || a.campos.length < 2 || !(diceIdioma(a) || diceIdioma(b))) continue; // un solo campo igual no basta para decir que es una traducción
      const ruta = dondeEstan(b.campos, JSON.stringify(a.campos));
      if (!ruta) continue;
      anadir(a.archivo, { archivo: b.archivo, etiqueta: b.etiqueta, quitar: [], poner: ruta });
      if (ruta.length) anadir(b.archivo, { archivo: a.archivo, etiqueta: a.etiqueta, quitar: ruta, poner: [] });
    }
  return salida;
}

/** Las otras versiones del mismo archivo: carpeta por idioma (content/es/x.md) o sufijo (x.es.md). */
export function versionesEnOtrosIdiomas(archivo: string, todos: string[]): string[] {
  const partes = archivo.split("/");
  const salida = new Set<string>();
  // carpeta por idioma
  partes.forEach((p, i) => {
    if (!IDIOMAS.includes(p)) return;
    for (const otro of IDIOMAS) {
      if (otro === p) continue;
      const cand = [...partes.slice(0, i), otro, ...partes.slice(i + 1)].join("/");
      if (todos.includes(cand)) salida.add(cand);
    }
  });
  // sufijo en el nombre: hola.es.md
  const m = /^(.*)\.([a-z]{2})\.(\w+)$/.exec(archivo);
  if (m && IDIOMAS.includes(m[2]))
    for (const otro of IDIOMAS) if (otro !== m[2] && todos.includes(`${m[1]}.${otro}.${m[3]}`)) salida.add(`${m[1]}.${otro}.${m[3]}`);
  return [...salida].sort();
}

// Teléfono (9 cifras, con o sin espacios) | fecha 12/05(/2026) | hora 9:30 | decimal 12,50 | número de 2+ cifras
const DATO = /(?<![\d:,./])(?:[6789]\d{2}[ .]?\d{3}[ .]?\d{3}|\d{1,2}\/\d{1,2}(?:\/\d{2,4})?|\d{1,2}:\d{2}|\d+[.,]\d+|\d{2,})(?![\d:,./]\d)/g;

/** Los datos de un texto que no dependen del idioma. Los teléfonos, sin espacios. */
export function datosClave(texto: string): string[] {
  return [...texto.matchAll(DATO)].map((m) => (/^[6789]\d{2}[ .]?\d{3}[ .]?\d{3}$/.test(m[0]) ? m[0].replace(/\D/g, "") : m[0]));
}

const valorEn = (datos: any, ruta: (string | number)[]) => ruta.reduce((x, k) => (x == null ? undefined : x[k]), datos);

type CambioDeTexto = { etiqueta: string; archivo: string; ruta: (string | number)[]; antes: any; despues: any };

/** Los textos que cambian dentro de un cambio. Si el panel no describe una lista (párrafos, horarios), el
 * cambio llega entero como una lista: se baja hasta cada texto que cambia, con su ruta. */
function textosCambiados(c: CambioDeTexto): CambioDeTexto[] {
  if (typeof c.antes === "string" && typeof c.despues === "string") return [c];
  if (!c.antes || !c.despues || typeof c.antes !== "object" || typeof c.despues !== "object") return [];
  return Object.keys(c.antes).flatMap((k) => textosCambiados({ ...c, ruta: [...c.ruta, Array.isArray(c.antes) ? Number(k) : k], antes: c.antes[k], despues: c.despues[k] }));
}

export function avisosDeIdiomas(
  cambios: CambioDeTexto[],
  todos: string[], // todos los archivos de contenido de la web
  leer: (archivo: string) => any, // datos de un archivo en la versión nueva
  gemelos: Map<string, Gemelo[]> = new Map(), // versiones que no se ven por el nombre (gemelosDelPanel)
): Aviso[] {
  const avisos: Aviso[] = [];
  for (const c of cambios.flatMap(textosCambiados)) {
    const nuevos = new Set(datosClave(c.despues));
    const quitados = datosClave(c.antes).filter((d) => !nuevos.has(d));
    if (!quitados.length) continue; // el cambio no toca ningún dato
    const porNombre: Gemelo[] = versionesEnOtrosIdiomas(c.archivo, todos).map((archivo) => ({ archivo, etiqueta: archivo, quitar: [], poner: [] }));
    for (const g of [...porNombre, ...(gemelos.get(c.archivo) ?? [])]) {
      // la misma ruta en el otro archivo (si va dentro de un bloque, se cambia el principio)
      if (g.quitar.some((k, i) => c.ruta[i] !== k)) continue;
      const otra = g.etiqueta;
      const v = valorEn(leer(g.archivo), [...g.poner, ...c.ruta.slice(g.quitar.length)]);
      if (typeof v !== "string") continue;
      // se comparan datos enteros, no trozos: «10» no está en «100» ni en «2010»
      const enLaOtra = new Set(datosClave(v));
      const siguen = quitados.filter((d) => enLaOtra.has(d));
      if (!siguen.length) continue;
      avisos.push({
        grave: false,
        donde: c.etiqueta,
        que: `has cambiado ${siguen.map((d) => `«${d}»`).join(", ")} aquí, pero en la otra versión (${otra}) sigue el dato viejo: la web se contradice según el idioma`,
        hacer: "cambia también ese dato en las otras versiones",
      });
    }
  }
  return avisos;
}
