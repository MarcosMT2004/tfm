// Lee un ZIP sin librerías. GitHub entrega los artefactos de las ejecuciones (aviso.md, resultado.json)
// dentro de un ZIP. Un ZIP termina con un índice («directorio central») que dice dónde está cada
// archivo; cada archivo va guardado tal cual (método 0) o comprimido con «deflate» (método 8), que
// Node ya sabe descomprimir (zlib.inflateRawSync).
import { inflateRawSync } from "node:zlib";

export function leerZip(zip: Buffer): Map<string, Buffer> {
  const archivos = new Map<string, Buffer>();
  // El final del índice empieza por la firma 0x06054b50; se busca desde el final (puede llevar comentario).
  let fin = -1;
  for (let i = zip.length - 22; i >= Math.max(0, zip.length - 65557); i--)
    if (zip.readUInt32LE(i) === 0x06054b50) {
      fin = i;
      break;
    }
  if (fin < 0) throw new Error("No es un ZIP");
  const total = zip.readUInt16LE(fin + 10);
  let p = zip.readUInt32LE(fin + 16); // dónde empieza el índice
  for (let n = 0; n < total; n++) {
    if (zip.readUInt32LE(p) !== 0x02014b50) throw new Error("ZIP dañado");
    const metodo = zip.readUInt16LE(p + 10);
    const comprimido = zip.readUInt32LE(p + 20);
    const largoNombre = zip.readUInt16LE(p + 28);
    const largoExtra = zip.readUInt16LE(p + 30);
    const largoComentario = zip.readUInt16LE(p + 32);
    const local = zip.readUInt32LE(p + 42); // dónde está la cabecera local del archivo
    const nombre = zip.toString("utf-8", p + 46, p + 46 + largoNombre);
    // la cabecera local tiene su propio nombre y extra; los datos van justo después
    const inicio = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
    const datos = zip.subarray(inicio, inicio + comprimido);
    if (!nombre.endsWith("/")) archivos.set(nombre, metodo === 8 ? inflateRawSync(datos) : Buffer.from(datos));
    p += 46 + largoNombre + largoExtra + largoComentario;
  }
  return archivos;
}

/** La suma de comprobación que lleva cada archivo de un ZIP (CRC-32). */
function crc32(b: Buffer): number {
  let c = ~0;
  for (const x of b) {
    c ^= x;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  }
  return ~c >>> 0;
}

/** Hace un ZIP con estos archivos, sin comprimir (método 0): para una hoja de cálculo o unos datos sobra. */
export function crearZip(archivos: Map<string, Buffer>): Buffer {
  const cuerpo: Buffer[] = [];
  const indice: Buffer[] = [];
  let donde = 0;
  for (const [ruta, datos] of archivos) {
    const nombre = Buffer.from(ruta);
    // lo que se repite en la cabecera de cada archivo y en el índice: versión, nombre en UTF-8, método, fecha, suma y tamaños
    const comun = Buffer.alloc(26);
    comun.writeUInt16LE(20, 0);
    comun.writeUInt16LE(0x0800, 2);
    comun.writeUInt16LE(0x21, 8); // 1 de enero de 1980: la fecha no importa y así el archivo sale siempre igual
    comun.writeUInt32LE(crc32(datos), 10);
    comun.writeUInt32LE(datos.length, 14);
    comun.writeUInt32LE(datos.length, 18);
    comun.writeUInt16LE(nombre.length, 22);
    const entrada = Buffer.alloc(46);
    entrada.writeUInt32LE(0x02014b50, 0);
    entrada.writeUInt16LE(20, 4);
    comun.copy(entrada, 6);
    entrada.writeUInt32LE(donde, 42);
    indice.push(entrada, nombre);
    cuerpo.push(Buffer.from([0x50, 0x4b, 3, 4]), comun, nombre, datos);
    if (ruta.endsWith(".command")) {
      // en Mac y Linux, para abrirlo con doble clic tiene que venir marcado como programa (permisos 755)
      entrada.writeUInt16LE(0x0314, 4);
      entrada.writeUInt32LE((0o100755 << 16) >>> 0, 38);
    }
    donde += 30 + nombre.length + datos.length;
  }
  const dentro = Buffer.concat(indice);
  const fin = Buffer.alloc(22);
  fin.writeUInt32LE(0x06054b50, 0);
  fin.writeUInt16LE(archivos.size, 8);
  fin.writeUInt16LE(archivos.size, 10);
  fin.writeUInt32LE(dentro.length, 12);
  fin.writeUInt32LE(donde, 16);
  return Buffer.concat([...cuerpo, dentro, fin]);
}
