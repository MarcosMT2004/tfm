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
