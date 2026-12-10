// Cómo se prueba cada web. Va en un JSON por web (carpeta webs/), para poder probar webs distintas
// sin tocar el código del Cliente Torpe.
import { readFileSync } from "node:fs";

export interface ConfigWeb {
  nombre: string;
  /** Orden que genera la web a partir de los datos (lo mismo que hace la publicación en GitHub). */
  construir: string;
  /** Archivo de configuración del panel de Pages CMS. */
  panel: string;
  /** Carpeta donde el panel guarda las fotos que sube el cliente. */
  subidas: string;
  /** Páginas que se abren en el navegador para buscar fallos. */
  paginas: string[];
  /** Archivo con lo que no se publica (como .gitignore). Opcional. */
  noSePublica?: string;
  /** Tamaño máximo de un archivo publicado (Cloudflare: 25 MB). */
  limiteArchivoMB: number;
}

export function leerConfig(ruta: string): ConfigWeb {
  return JSON.parse(readFileSync(ruta, "utf-8")) as ConfigWeb;
}
