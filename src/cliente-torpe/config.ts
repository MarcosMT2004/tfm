// Cómo se prueba cada web. Va en un JSON por web (carpeta webs/), para poder probar webs distintas
// sin tocar el código del Cliente Torpe.
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { darConfianza } from "../limites.js";

export interface ConfigWeb {
  nombre: string;
  /** Orden que genera la web (lo mismo que hace la publicación). «{python}» se cambia por python3 o python. */
  construir: string;
  /** Archivo de configuración del panel de Pages CMS. */
  panel: string;
  /** Carpeta donde queda la web generada («.» si se genera encima, como Víctor; «dist», «_site»…). */
  salida: string;
  /** Páginas que se miran primero si cambian (relativas a «salida»). */
  paginas?: string[];
  /** Cuántas páginas cambiadas se abren como mucho en el navegador por cada cambio raro. */
  maxPaginas?: number;
  /** Archivo con lo que no se publica (como .gitignore). Opcional. */
  noSePublica?: string;
  /** Tamaño máximo de un archivo publicado (Cloudflare: 25 MB). */
  limiteArchivoMB: number;
  /**
   * Texto (expresión regular) que reconoce los avisos de las comprobaciones propias de la web, las que
   * paran la publicación a propósito (por ejemplo «内容检查失败» en el portfolio). Eso cuenta como «frenado».
   */
  frenado?: string;
  /** Carpetas que el generador puede borrar y hay que recuperar antes de cada prueba (Víctor: img). */
  restaurar?: string[];
  /**
   * Archivo de redirecciones de la web, dentro de la carpeta de la web («_redirects» en Víctor,
   * «public/_redirects» en Astro). Si está, el Guardián añade ahí las de las páginas que cambian de nombre.
   */
  redirecciones?: string;
  /** Marcos ha dicho que se fía de quien la hizo: se genera sin límites (limites.ts). Solo vale en webs/, no si lo dice la propia web. */
  confianza?: boolean;
  /** Ronda 6, mejora 7: frases que no deberían desaparecer de la web («Reservar», el nombre…). Aviso leve. */
  frases?: string[];
  /** Ronda 6, mejora 5: campos delicados que Marcos quiere ver antes de publicar (ver guardian/delicados.ts). */
  delicados?: string[];
  /** Ronda 6, mejora 4: marca del informe del mes (nombre, logo y color de Marcos). */
  marca?: { nombre?: string; logo?: string; color?: string };
}

function pythonDisponible(): string {
  for (const p of ["python3", "python"]) {
    try {
      execSync(`${p} --version`, { stdio: "ignore" });
      return p;
    } catch {
      /* en Windows «python3» suele ser solo el acceso a la Microsoft Store */
    }
  }
  return "python";
}

export function leerConfig(ruta: string): ConfigWeb {
  const cfg = JSON.parse(readFileSync(ruta, "utf-8")) as ConfigWeb;
  if (cfg.construir.includes("{python}")) cfg.construir = cfg.construir.replaceAll("{python}", pythonDisponible());
  if (cfg.confianza && basename(ruta) !== ".guardian.json") darConfianza();
  return cfg;
}
