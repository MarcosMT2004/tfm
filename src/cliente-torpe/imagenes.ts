// Fotos raras que un cliente podría subir desde el panel. Se generan una vez, sin depender de ninguna
// librería: un PNG es una cabecera más las filas de píxeles comprimidas con zlib.
import { createDeflate, crc32, deflateSync } from "node:zlib";
import { createWriteStream, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { finished } from "node:stream/promises";

function trozo(tipo: string, datos: Buffer): Buffer {
  const largo = Buffer.alloc(4);
  largo.writeUInt32BE(datos.length);
  const cuerpo = Buffer.concat([Buffer.from(tipo, "ascii"), datos]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(cuerpo) >>> 0);
  return Buffer.concat([largo, cuerpo, crc]);
}

function cabecera(ancho: number, alto: number, bits: number, color: number): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(ancho, 0);
  ihdr.writeUInt32BE(alto, 4);
  ihdr[8] = bits;
  ihdr[9] = color; // 0 gris, 2 RGB, 6 RGBA
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), trozo("IHDR", ihdr)]);
}

/** PNG pequeño en memoria; fila(y) devuelve los bytes de una fila. */
function pngPequeno(ancho: number, alto: number, color: number, fila: (y: number) => Buffer): Buffer {
  const filas: Buffer[] = [];
  for (let y = 0; y < alto; y++) filas.push(Buffer.concat([Buffer.from([0]), fila(y)]));
  return Buffer.concat([cabecera(ancho, alto, 8, color), trozo("IDAT", deflateSync(Buffer.concat(filas))), trozo("IEND", Buffer.alloc(0))]);
}

/** PNG grande escrito por partes, para no llenar la memoria. */
async function pngGrande(ruta: string, ancho: number, alto: number, bits: number, color: number, fila: (y: number) => Buffer) {
  const comprimidos: Buffer[] = [];
  const z = createDeflate({ level: 1 });
  z.on("data", (b: Buffer) => comprimidos.push(b));
  for (let y = 0; y < alto; y++) {
    if (!z.write(Buffer.concat([Buffer.from([0]), fila(y)]))) await new Promise((r) => z.once("drain", r));
  }
  z.end();
  await finished(z);
  const out = createWriteStream(ruta);
  out.write(cabecera(ancho, alto, bits, color));
  out.write(trozo("IDAT", Buffer.concat(comprimidos)));
  out.write(trozo("IEND", Buffer.alloc(0)));
  out.end();
  await finished(out);
}

export const FOTOS_RARAS = {
  "no-es-imagen.jpg": "un archivo de texto con nombre de foto",
  "cortada.png": "una foto que se subió a medias (le falta el final)",
  "pesada.png": "una foto de unos 27 MB (como un original de cámara)",
  "gigante.png": "una foto de 14.000 × 14.000 píxeles",
  "transparente.png": "un PNG con fondo transparente",
  "alargada.png": "una foto muy estrecha y alta (60 × 3000)",
} as const;
export type FotoRara = keyof typeof FOTOS_RARAS;

/** Crea las fotos raras en `carpeta` (solo las que falten) y devuelve la carpeta. */
export async function prepararFotosRaras(carpeta: string): Promise<string> {
  mkdirSync(carpeta, { recursive: true });
  const r = (n: string) => join(carpeta, n);
  if (!existsSync(r("no-es-imagen.jpg"))) writeFileSync(r("no-es-imagen.jpg"), "Esto no es una foto, es un texto.\n");
  if (!existsSync(r("transparente.png")))
    writeFileSync(r("transparente.png"), pngPequeno(400, 300, 6, (y) => Buffer.alloc(400 * 4, y < 150 ? 0 : 200)));
  if (!existsSync(r("alargada.png"))) writeFileSync(r("alargada.png"), pngPequeno(60, 3000, 2, () => Buffer.alloc(60 * 3, 120)));
  if (!existsSync(r("cortada.png"))) {
    const entera = pngPequeno(800, 600, 2, () => randomBytes(800 * 3));
    writeFileSync(r("cortada.png"), entera.subarray(0, Math.floor(entera.length * 0.4)));
  }
  if (!existsSync(r("pesada.png"))) await pngGrande(r("pesada.png"), 3000, 3000, 8, 2, () => randomBytes(3000 * 3));
  if (!existsSync(r("gigante.png"))) await pngGrande(r("gigante.png"), 14000, 14000, 1, 0, () => Buffer.alloc(1750, 0xaa));
  return carpeta;
}
