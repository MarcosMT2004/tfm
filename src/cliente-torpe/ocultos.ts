// Datos que el panel no muestra. Pages CMS (3.x), al guardar, reescribe el archivo SOLO con los campos
// que describe .pages.yml: el resto se borra sin avisar. Lo dice su documentación («Keys in the file that
// aren't described by your fields are removed») y se ve en su código (projectContentFields). Se evita con
// «settings: content: merge: true», que conserva lo que no está en el panel.
//
// Ejemplo real: las páginas de Ajat llevan «kind: legal», que no está en el panel. Si el cliente edita el
// aviso legal, «kind» desaparece, la página pasa a «libre» y pierde el bloque de contacto, sin ningún error.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import YAML from "yaml";
import { formatoDe, leerDatos } from "./datos.js";
import { CampoPanel } from "./panel.js";
import { archivoDelPanel } from "./panel.js";

export interface DatoSinCampo {
  seccion: string; // la sección del panel («Páginas»)
  clave: string; // «kind», o «obras[].año» si está dentro de una lista
  archivos: string[]; // dónde aparece
}

const limpia = (p: string) => String(p).replace(/^\/+|\/+$/g, "");

/** ¿Pages CMS conserva lo que no está en el panel? Solo con «settings.content.merge: true». */
export function guardaTodo(carpeta: string, archivoPanel: string): boolean {
  const panel = archivoDelPanel(join(carpeta, archivoPanel));
  return panel?.settings?.content?.merge === true;
}

/** Las claves de unos datos que no describe ningún campo del panel (bajando por bloques y listas). */
export function clavesSinCampo(datos: any, defs: CampoPanel[], prefijo = ""): string[] {
  if (!datos || typeof datos !== "object") return [];
  // un archivo que es una lista entera (noticias.json = [ … ]): se mira cada elemento
  if (Array.isArray(datos)) return [...new Set(datos.flatMap((x) => clavesSinCampo(x, defs, `${prefijo}[].`)))];
  const salida: string[] = [];
  for (const k of Object.keys(datos)) {
    const d = defs.find((x) => x.name === k);
    if (!d) salida.push(prefijo + k);
    else if (d.type === "object" && d.fields) {
      const lista = Array.isArray(datos[k]);
      for (const x of lista ? datos[k] : [datos[k]]) salida.push(...clavesSinCampo(x, d.fields, `${prefijo}${k}${lista ? "[]" : ""}.`));
    }
  }
  return [...new Set(salida)];
}

/** Todo lo que hay en los datos de la web y el panel no describe: lo que Pages CMS borraría al guardar. */
export function datosSinCampo(carpeta: string, archivoPanel: string): DatoSinCampo[] {
  const panel = archivoDelPanel(join(carpeta, archivoPanel));
  const salida: DatoSinCampo[] = [];
  for (const entrada of panel.content ?? []) {
    const seccion = entrada.label ?? entrada.name;
    let archivos: string[] = [];
    if (entrada.type === "file") archivos = [limpia(entrada.path)];
    else if (entrada.type === "collection" && existsSync(join(carpeta, limpia(entrada.path))))
      archivos = readdirSync(join(carpeta, limpia(entrada.path))).filter((f) => /\.(md|mdx|json|ya?ml)$/.test(f)).sort().map((f) => `${limpia(entrada.path)}/${f}`);
    for (const archivo of archivos.filter((a) => existsSync(join(carpeta, a)))) {
      const datos = leerDatos(join(carpeta, archivo), formatoDe(archivo, entrada.format));
      for (const clave of clavesSinCampo(datos, entrada.fields ?? [])) {
        const ya = salida.find((x) => x.seccion === seccion && x.clave === clave);
        if (ya) ya.archivos.push(archivo);
        else salida.push({ seccion, clave, archivos: [archivo] });
      }
    }
  }
  return salida;
}
