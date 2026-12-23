// Ronda 8, función 3: avisos con fecha. El cliente escribe en su panel «Cerrado por vacaciones», elige desde
// qué día hasta qué día, y el aviso sale y se quita solo. Vale para cualquier web, porque las fechas las mira
// el navegador del visitante (plantillas/aviso/aviso.js): no hace falta volver a publicar ni gasta minutos.
// Aquí está lo que hace falta para ponerlo en una web (tres cosas: los archivos, una línea en cada página y
// una sección en el panel) y lo que revisa el Guardián cuando el cliente lo cambia.
import { readFileSync } from "node:fs";
import YAML from "yaml";
import type { Aviso } from "./comprobaciones.js";
import { diaAqui } from "../app/mensual.js";

export const guionDelAviso = (color: string, raiz = ".") => readFileSync(`${raiz}/plantillas/aviso/aviso.js`, "utf-8").replace(/var COLOR = "#\w+"/, `var COLOR = "${color}"`);

/** Dónde guardar un archivo para que se publique tal cual, y con qué dirección. */
export function dondeSePublica(archivos: string[], salida: string, medios: { input: string; output: string } | undefined): { carpeta: string; url: string } | undefined {
  if (salida === ".") return { carpeta: "", url: "" };
  for (const carpeta of ["public", "static"]) if (carpeta !== salida && archivos.some((a) => a.startsWith(`${carpeta}/`))) return { carpeta, url: "" };
  // las fotos que sube el cliente se publican seguro, y el panel dice con qué dirección
  if (medios?.output?.startsWith("/")) return { carpeta: medios.input.replace(/^\/|\/$/g, ""), url: medios.output.replace(/\/$/, "") };
  return undefined;
}

/** Los archivos que pueden llevar el final de la página: HTML, plantillas y programas que la generan. */
export const PUEDE_SER_PAGINA = /\.(html?|astro|njk|liquid|hbs|ejs|eta|webc|vue|svelte|py|mjs|js|ts)$/i;

/** El archivo con la línea que carga el aviso, o undefined si no le toca (no cierra la página, o ya la tiene). */
export function conEtiqueta(archivo: string, texto: string, url: string): string | undefined {
  if (!PUEDE_SER_PAGINA.test(archivo) || texto.includes(url)) return undefined;
  const pos = texto.lastIndexOf("</body>");
  if (pos < 0) return undefined;
  // sin comillas a propósito: así vale también dentro de un texto de Python o JavaScript, escrito con las que sea
  const linea = /\.astro$/i.test(archivo) ? `<script is:inline src="${url}" defer></script>` : `<script src=${url} defer></script>`;
  const sangria = texto.slice(0, pos).match(/(^|\n)([ \t]*)$/);
  return texto.slice(0, pos) + linea + (sangria ? `\n${sangria[2]}` : "") + texto.slice(pos);
}

const SECCION = `- name: aviso
  label: "📢 Aviso con fechas"
  type: file
  path: RUTA
  format: json
  fields:
    - name: texto
      label: Qué quieres avisar (déjalo vacío para no poner nada)
      type: string
      options: { maxlength: 140 }
      pattern: { regex: "^(?![\\\\s\\\\S]*\\\\S{31})[^<>]*$", message: "Sin palabras de más de 30 letras seguidas ni signos < >" }
    - name: desde
      label: Primer día que se ve
      type: date
    - name: hasta
      label: Último día que se ve (después se quita solo)
      type: date
    - name: enlace
      label: Enlace para saber más (no hace falta)
      type: string
      pattern: { regex: "^((https://|mailto:|tel:)\\\\S+)?$", message: "Tiene que empezar por https://, mailto: o tel:" }
`;

/** El panel con la sección del aviso al final de «content», o undefined si ya la tiene. Conserva los comentarios. */
export function conAvisoEnElPanel(panel: string, ruta: string): string | undefined {
  const contenido = YAML.parse(panel)?.content;
  if (!Array.isArray(contenido) || contenido.some((c) => c?.name === "aviso")) return undefined;
  const lineas = panel.replace(/\r\n/g, "\n").split("\n");
  const inicio = lineas.findIndex((l) => /^content:/.test(l));
  const sangria = lineas.slice(inicio + 1).find((l) => /^\s*- /.test(l))?.match(/^\s*/)?.[0];
  if (inicio < 0 || sangria === undefined) return undefined;
  // «content» acaba en la siguiente clave pegada al margen (o al final del archivo)
  let fin = lineas.findIndex((l, i) => i > inicio && /^[^\s#-]/.test(l));
  if (fin < 0) fin = lineas.length;
  while (fin > inicio && !/\S/.test(lineas[fin - 1])) fin--;
  while (/^#/.test(lineas[fin - 1])) fin--; // un comentario pegado al margen es de la clave siguiente
  const seccion = SECCION.replace("RUTA", ruta).trimEnd().split("\n").map((l) => sangria + l);
  return [...lineas.slice(0, fin), ...seccion, ...lineas.slice(fin)].join("\n").replace(/\n*$/, "\n");
}

const dia = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : undefined);
const enCristiano = (d: string) => d.split("-").reverse().map(Number).join("/");

/** Lo que el Guardián le dice al cliente del aviso que acaba de guardar. Nunca frena: la web no se rompe. */
export function avisosDelAvisoWeb(archivos: { archivo: string; datos: any }[], hoy: Date): Aviso[] {
  const ahora = diaAqui(hoy);
  return archivos.flatMap(({ archivo, datos }): Aviso[] => {
    if (!/(^|\/)aviso\.json$/.test(archivo) || !String(datos?.texto ?? "").trim()) return [];
    const [desde, hasta] = [dia(datos.desde), dia(datos.hasta)];
    const aviso = (que: string, hacer: string): Aviso[] => [{ grave: false, donde: "Aviso con fechas", que, hacer }];
    if (desde && hasta && hasta < desde) return aviso(`las fechas están al revés: empieza el ${enCristiano(desde)} y acaba el ${enCristiano(hasta)}, así que no se va a ver nunca`, "cambia una de las dos fechas");
    if (hasta && hasta < ahora) return aviso(`el último día (${enCristiano(hasta)}) ya ha pasado: no se ve en la web`, "pon una fecha nueva, o borra el texto si ya no hace falta");
    if (!hasta) return aviso("no tiene fecha de fin: se quedará puesto hasta que borres el texto", "si quieres que se quite solo, pon el último día");
    return [];
  });
}
