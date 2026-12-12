// Idea 7 de la tercera ronda: idiomas desincronizados. En una web en español, valenciano e inglés, el
// cliente cambia el horario o el precio en un idioma y en los demás se queda el viejo: no se rompe nada,
// pero la web se contradice. El Guardián mira los DATOS (horas, precios, fechas, teléfonos, números), que
// son iguales en todos los idiomas, y avisa si el dato viejo sigue en otra versión. Sin traducir nada.
import type { Aviso } from "./comprobaciones.js";

const IDIOMAS = ["es", "en", "ca", "va", "fr", "de", "it", "pt", "eu", "gl"];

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

export function avisosDeIdiomas(
  cambios: { etiqueta: string; archivo: string; ruta: (string | number)[]; antes: any; despues: any }[],
  todos: string[], // todos los archivos de contenido de la web
  leer: (archivo: string) => any, // datos de un archivo en la versión nueva
): Aviso[] {
  const avisos: Aviso[] = [];
  for (const c of cambios) {
    if (typeof c.antes !== "string" || typeof c.despues !== "string") continue;
    const nuevos = new Set(datosClave(c.despues));
    const quitados = datosClave(c.antes).filter((d) => !nuevos.has(d));
    if (!quitados.length) continue; // el cambio no toca ningún dato
    for (const otra of versionesEnOtrosIdiomas(c.archivo, todos)) {
      const v = valorEn(leer(otra), c.ruta);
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
