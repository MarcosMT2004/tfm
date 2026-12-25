// Guardar y leer los datos de Marcos (webs, clientes, precios…). Son archivos JSON en la carpeta «datos».
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { cifrar, descifrar, esPrivado } from "./cifrar.js";

/**
 * Se escribe aparte y se cambia por el bueno de una vez: si la app se cierra a mitad, o el disco se llena, queda lo de
 * antes entero. Escribiendo encima, el archivo podía quedar cortado y la app no volvía a abrir.
 */
export function guardarJson(archivo: string, datos: unknown) {
  mkdirSync(dirname(archivo), { recursive: true });
  const provisional = `${archivo}.nuevo`;
  try {
    const texto = JSON.stringify(datos, null, 2) + "\n";
    writeFileSync(provisional, esPrivado(archivo) ? cifrar(texto) : texto);
    renameSync(provisional, archivo);
  } finally {
    rmSync(provisional, { force: true });
  }
}

/** Lo guardado, o `siNoEsta`. Si está dañado se dice cuál es: tomarlo por vacío borraría lo de Marcos al guardar. */
export function leerJson(archivo: string, siNoEsta: any): any {
  if (!existsSync(archivo)) return siNoEsta;
  try {
    return JSON.parse(descifrar(readFileSync(archivo, "utf-8")));
  } catch (e: any) {
    throw new Error(`El archivo «${archivo}» está dañado y no se puede leer (${e.message})`);
  }
}
