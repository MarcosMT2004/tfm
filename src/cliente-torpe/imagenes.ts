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
  "vertical.png": "una foto vertical de móvil (900 × 1600) donde la web espera una apaisada",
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
  // degradado de arriba abajo: si se recorta, en la captura se nota que falta la parte de arriba y la de abajo
  if (!existsSync(r("vertical.png"))) writeFileSync(r("vertical.png"), pngPequeno(900, 1600, 2, (y) => Buffer.alloc(900 * 3, Math.floor((y / 1600) * 255))));
  if (!existsSync(r("cortada.png"))) {
    const entera = pngPequeno(800, 600, 2, () => randomBytes(800 * 3));
    writeFileSync(r("cortada.png"), entera.subarray(0, Math.floor(entera.length * 0.4)));
  }
  if (!existsSync(r("pesada.png"))) await pngGrande(r("pesada.png"), 3000, 3000, 8, 2, () => randomBytes(3000 * 3));
  if (!existsSync(r("gigante.png"))) await pngGrande(r("gigante.png"), 14000, 14000, 1, 0, () => Buffer.alloc(1750, 0xaa));
  return carpeta;
}

/**
 * La misma foto con los datos EXIF que pone un móvil: el giro y la ubicación GPS. Sirve para probar
 * el Guardián con fotos de verdad (ampliación 4). Se quita el EXIF que tuviera y se pone uno nuevo,
 * escrito a mano en orden «MM» (el de los iPhone): tabla principal (giro y enlace al GPS) y tabla del GPS.
 */
export function conExif(jpg: Buffer, o: { giro?: number; lat?: number; lon?: number }): Buffer {
  // 1. Trozos del JPG sin el EXIF viejo (los trozos van «FF xx + largo» hasta que empiezan los píxeles)
  const trozos: Buffer[] = [];
  let i = 2;
  while (i + 4 <= jpg.length && jpg[i] === 0xff && jpg[i + 1] !== 0xda) {
    const fin = i + 2 + jpg.readUInt16BE(i + 2);
    if (!(jpg[i + 1] === 0xe1 && jpg.toString("binary", i + 4, i + 10) === "Exif\0\0")) trozos.push(jpg.subarray(i, fin));
    i = fin;
  }
  const resto = jpg.subarray(i);
  // 2. EXIF nuevo
  const entrada = (etiqueta: number, tipo: number, n: number, valor: Buffer | number) => {
    const b = Buffer.alloc(12);
    b.writeUInt16BE(etiqueta, 0);
    b.writeUInt16BE(tipo, 2);
    b.writeUInt32BE(n, 4);
    if (Buffer.isBuffer(valor)) valor.copy(b, 8);
    else if (tipo === 3) b.writeUInt16BE(valor, 8);
    else b.writeUInt32BE(valor, 8);
    return b;
  };
  const tabla = (e: Buffer[]) => {
    const n = Buffer.alloc(2);
    n.writeUInt16BE(e.length);
    return Buffer.concat([n, ...e, Buffer.alloc(4)]);
  };
  const conGps = o.lat !== undefined && o.lon !== undefined;
  const principal: Buffer[] = [entrada(0x0112, 3, 1, o.giro ?? 1)];
  const tamPrincipal = 2 + 12 * (conGps ? 2 : 1) + 4;
  if (conGps) principal.push(entrada(0x8825, 4, 1, 8 + tamPrincipal));
  let tiff = Buffer.concat([Buffer.from("MM\0*", "binary"), Buffer.from([0, 0, 0, 8]), tabla(principal)]);
  if (conGps) {
    // grados, minutos y segundos como fracciones (6 números de 4 bytes), detrás de la tabla del GPS
    const gms = (x: number) => {
      const a = Math.abs(x), g = Math.floor(a), m = Math.floor((a - g) * 60), s = Math.round(((a - g) * 60 - m) * 60 * 100);
      const b = Buffer.alloc(24);
      [g, 1, m, 1, s, 100].forEach((v, k) => b.writeUInt32BE(v, 4 * k));
      return b;
    };
    const datos = 8 + tamPrincipal + 2 + 12 * 4 + 4;
    const gps = tabla([
      entrada(0x0001, 2, 2, Buffer.from(o.lat! >= 0 ? "N\0" : "S\0", "binary")),
      entrada(0x0002, 5, 3, datos),
      entrada(0x0003, 2, 2, Buffer.from(o.lon! >= 0 ? "E\0" : "W\0", "binary")),
      entrada(0x0004, 5, 3, datos + 24),
    ]);
    tiff = Buffer.concat([tiff, gps, gms(o.lat!), gms(o.lon!)]);
  }
  const app1 = Buffer.concat([Buffer.from("Exif\0\0", "binary"), tiff]);
  const cab = Buffer.from([0xff, 0xe1, 0, 0]);
  cab.writeUInt16BE(app1.length + 2, 2);
  return Buffer.concat([jpg.subarray(0, 2), cab, app1, ...trozos, resto]);
}
