// Llevar lo que Marcos ha escrito en la app a otro ordenador (ronda 15). Los clientes, los precios o las maquetas
// no se suben a GitHub, porque el código es público: hasta ahora había que copiar los archivos a mano. Va todo en
// un solo .zip. El token de GitHub no va nunca: cada ordenador lleva el suyo. El .zip va sin cifrar (cifrar.ts).
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { cifrar, descifrar, esPrivado } from "./cifrar.js";
import { crearZip, leerZip } from "./zip.js";

/** Lo que se lleva. La carpeta de maquetas va entera, con sus fotos. */
const LLEVA: Record<string, string> = {
  "clientes.json": "Clientes y cobros",
  "material.json": "Lo que falta de cada cliente",
  "tarifas.json": "Tus precios",
  "firma.json": "Tu firma y tu color",
  "legales.json": "Datos para las páginas legales",
  "entregas.json": "Lo marcado al entregar",
  "revision-callados.json": "Avisos de la revisión que has callado",
  "prueba-usuarios.json": "La prueba con usuarios",
};
const MAQUETA = /^maquetas\/([\w-]+\.json|fotos\/[0-9a-f]{16}\.jpg)$/;

const deMaquetas = (carpeta: string) => (existsSync(join(carpeta, "maquetas")) ? (readdirSync(join(carpeta, "maquetas"), { recursive: true }) as string[]).map((f) => `maquetas/${f.replaceAll("\\", "/")}`).filter((f) => MAQUETA.test(f)) : []);

/** Sin cifrar: la llave es de este ordenador, y en el otro no se podría abrir. */
const leer = (archivo: string) => (archivo.endsWith(".json") ? Buffer.from(descifrar(readFileSync(archivo, "utf-8"))) : readFileSync(archivo));

export function empaquetarDatos(carpeta = "datos"): Buffer {
  const rutas = [...Object.keys(LLEVA).filter((f) => existsSync(join(carpeta, f))), ...deMaquetas(carpeta)];
  return crearZip(new Map(rutas.map((r) => [r, leer(join(carpeta, r))])));
}

/** Los archivos del .zip que son de la app. Lo demás (otras rutas, un token) ni se mira. */
function suyos(zip: Buffer): Map<string, Buffer> {
  let todos = new Map<string, Buffer>();
  try {
    todos = leerZip(zip);
  } catch {
    // no es un .zip: se dice abajo
  }
  const suyos = new Map([...todos].filter(([r]) => Object.hasOwn(LLEVA, r) || MAQUETA.test(r)));
  if (!suyos.size) throw new Error("Ese archivo no es de «Llevar tus datos». Tiene que ser el .zip que descargaste en el otro ordenador.");
  for (const [r, datos] of suyos)
    if (r.endsWith(".json"))
      try {
        JSON.parse(datos.toString("utf-8"));
      } catch {
        throw new Error(`El archivo está dañado (${r}). Vuelve a descargarlo.`);
      }
  return suyos;
}

/** Cuántos hay, si es una lista; si no, «sí» o «no». */
function cuantosHay(texto: string | undefined): string {
  if (texto === undefined) return "no";
  try {
    const d = JSON.parse(texto);
    return Array.isArray(d) ? String(d.length) : "sí";
  } catch {
    return "sí";
  }
}

/** Qué viene en el archivo y qué hay ahora aquí, para decidir antes de cambiar nada. */
export function queTrae(zip: Buffer, carpeta = "datos"): { nombre: string; viene: string; aqui: string }[] {
  const archivos = suyos(zip);
  const maquetas = [...archivos.keys()].filter((r) => MAQUETA.test(r) && r.endsWith(".json")).length;
  const de = (r: string) => (existsSync(join(carpeta, r)) ? leer(join(carpeta, r)).toString("utf-8") : undefined);
  return [
    ...Object.entries(LLEVA).flatMap(([r, nombre]) => (archivos.has(r) ? [{ nombre, viene: cuantosHay(archivos.get(r)!.toString("utf-8")), aqui: cuantosHay(de(r)) }] : [])),
    ...(maquetas ? [{ nombre: "Maquetas", viene: String(maquetas), aqui: String(deMaquetas(carpeta).filter((r) => r.endsWith(".json")).length) }] : []),
  ];
}

/** Pone lo del archivo en su sitio. Lo que hubiera antes se queda en una copia, y se devuelve dónde. */
export function ponerDatos(zip: Buffer, carpeta = "datos"): string {
  const archivos = suyos(zip);
  const copia = join(carpeta, "cache", `antes-de-traer-${new Date().toISOString().replace(/\D/g, "").slice(0, 14)}`);
  mkdirSync(copia, { recursive: true });
  for (const [r, datos] of archivos) {
    const sitio = join(carpeta, r);
    if (existsSync(sitio)) cpSync(sitio, join(copia, r), { recursive: true });
    mkdirSync(dirname(sitio), { recursive: true });
    writeFileSync(sitio, esPrivado(sitio) ? cifrar(datos.toString("utf-8")) : datos);
  }
  return copia;
}
