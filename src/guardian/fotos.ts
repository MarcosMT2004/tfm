// Las fotos que sube el cliente: lo que no se ve a simple vista y puede dar un disgusto.
//   - la ubicación GPS donde se hizo la foto (si la saca en casa, la web puede publicar dónde vive)
//   - fotos de iPhone en HEIC, que Chrome y Android no enseñan
//   - fotos guardadas de lado (el móvil apunta el giro en vez de girar los píxeles)
//   - fotos enormes, recién sacadas de la cámara, que hacen la web lenta
// Se leen solo las cabeceras del archivo, a mano y sin librerías: es lo que el tribunal puede seguir.
import { closeSync, existsSync, openSync, readdirSync, readSync, statSync } from "node:fs";
import { join } from "node:path";
import { Aviso } from "./comprobaciones.js";
import type { Cambio } from "./cambios.js";
import { LIMITE_RECORTE, parteOculta } from "../cliente-torpe/recorte.js";

export interface DatosFoto {
  formato: "jpg" | "png" | "heic" | "otro";
  ancho: number; // 0 si no se sabe
  alto: number;
  giro: number; // «Orientation» del EXIF: 1 = derecha, 3 = boca abajo, 5 a 8 = de lado
  gps: boolean; // lleva latitud dentro
  bytes: number;
}

/** Los primeros bytes del archivo: las cabeceras de un JPG caben de sobra en 512 KB. */
function principio(ruta: string, max = 512 * 1024): Buffer {
  const fd = openSync(ruta, "r");
  const b = Buffer.alloc(Math.min(max, statSync(ruta).size));
  readSync(fd, b, 0, b.length, 0);
  closeSync(fd);
  return b;
}

/** Datos EXIF (formato TIFF): una tabla de etiquetas; 0x0112 es el giro y 0x8825 apunta a la tabla del GPS. */
function leerExif(t: Buffer): { giro: number; gps: boolean } {
  const le = t.toString("binary", 0, 2) === "II"; // orden de los bytes: «II» Intel o «MM» Motorola
  const u16 = (i: number) => (le ? t.readUInt16LE(i) : t.readUInt16BE(i));
  const u32 = (i: number) => (le ? t.readUInt32LE(i) : t.readUInt32BE(i));
  const etiquetas = (inicio: number) => {
    const m = new Map<number, number>(); // etiqueta → posición de su entrada
    if (inicio + 2 > t.length) return m;
    for (let k = 0, n = u16(inicio); k < n && inicio + 2 + 12 * (k + 1) <= t.length; k++) m.set(u16(inicio + 2 + 12 * k), inicio + 2 + 12 * k);
    return m;
  };
  const principal = etiquetas(u32(4));
  const giro = principal.has(0x0112) ? u16(principal.get(0x0112)! + 8) : 1;
  // la tabla del GPS existe a veces vacía (ubicación apagada): solo cuenta si trae la latitud (0x0002)
  const gps = principal.has(0x8825) && etiquetas(u32(principal.get(0x8825)! + 8)).has(0x0002);
  return { giro, gps };
}

export function leerFoto(ruta: string): DatosFoto {
  const b = principio(ruta);
  const d: DatosFoto = { formato: "otro", ancho: 0, alto: 0, giro: 1, gps: false, bytes: statSync(ruta).size };
  if (b.toString("ascii", 4, 8) === "ftyp") {
    // HEIC es una «caja ftyp» con la marca heic/heix/hevc… (AVIF usa la misma caja con «avif»)
    const marcas = b.toString("binary", 8, Math.min(b.length, 64));
    if (/hei[cmsx]|hev[cmsx]/.test(marcas) && !marcas.includes("avif")) d.formato = "heic";
    return d;
  }
  if (b.toString("hex", 0, 8) === "89504e470d0a1a0a") return { ...d, formato: "png", ancho: b.readUInt32BE(16), alto: b.readUInt32BE(20) };
  if (b.toString("hex", 0, 3) !== "ffd8ff") return d;
  d.formato = "jpg";
  // un JPG son trozos «FF xx + largo»: APP1 (E1) trae el EXIF y SOF (C0…CF) el tamaño
  for (let i = 2; i + 4 <= b.length && b[i] === 0xff; ) {
    const tipo = b[i + 1];
    if (tipo === 0xd9 || tipo === 0xda) break; // fin, o empiezan los píxeles
    const largo = b.readUInt16BE(i + 2);
    if (tipo === 0xe1 && b.toString("binary", i + 4, i + 10) === "Exif\0\0") {
      try {
        Object.assign(d, leerExif(b.subarray(i + 10, i + 2 + largo)));
      } catch {
        // EXIF cortado o mal escrito: la foto se ve igual; sin giro ni ubicación que leer
      }
    }
    if (tipo >= 0xc0 && tipo <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(tipo) && i + 9 <= b.length) {
      d.alto = b.readUInt16BE(i + 5);
      d.ancho = b.readUInt16BE(i + 7);
    }
    i += 2 + largo;
  }
  return d;
}

const LADO_MAX = 6000; // píxeles: más que una pantalla 4K de lado a lado
const PESO_MAX = 10 * 1024 * 1024;

/** Avisos sobre las fotos subidas en este cambio (rutas dentro de la carpeta de la web). */
export function avisosDeFotos(fotosNuevas: string[], carpeta: string): Aviso[] {
  const avisos: Aviso[] = [];
  for (const rel of fotosNuevas) {
    let f: DatosFoto;
    try {
      f = leerFoto(join(carpeta, rel));
    } catch {
      continue; // borrada o ilegible: de eso ya avisa comprobaciones.ts
    }
    const donde = `Foto subida «${rel.split("/").pop()}»`;
    if (f.formato === "heic")
      avisos.push({ grave: true, donde, que: "es una foto de iPhone en formato HEIC, que Chrome y los móviles Android no enseñan", hacer: "en el iPhone, Ajustes › Cámara › Formatos › «Más compatible», o compártela como JPG, y súbela otra vez" });
    if (f.gps)
      avisos.push({ grave: false, donde, que: "lleva dentro la ubicación GPS donde se hizo; si la web la publica tal cual, cualquiera puede ver dónde se sacó", hacer: "si es de casa, súbela otra vez sin ubicación (en el móvil, al compartir: «Opciones» › quitar la ubicación)" });
    if (f.giro !== 1)
      avisos.push({ grave: false, donde, que: `está guardada ${f.giro >= 5 ? "de lado" : "girada"} y solo un dato interno dice cómo ponerla derecha; si la web lo quita al reducirla, se verá torcida`, hacer: "mírala en la vista previa; si sale torcida, gírala en el móvil, guárdala y súbela otra vez" });
    if (Math.max(f.ancho, f.alto) > LADO_MAX || f.bytes > PESO_MAX)
      avisos.push({ grave: false, donde, que: `es enorme (${f.ancho} × ${f.alto} píxeles, ${(f.bytes / 1048576).toFixed(1)} MB) y hará la web lenta`, hacer: "redúcela a unos 2000 píxeles de ancho antes de subirla" });
  }
  return avisos;
}

const ES_FOTO = /\.(jpe?g|png|webp|gif|avif)$/i;

/**
 * Cuántas fotos JPG de una carpeta (la web ya generada) llevan todavía la ubicación GPS. Muchas webs
 * (Astro, Eleventy Image) rehacen las fotos al generar y la quitan: entonces el aviso sobra (Ampliación 4,
 * medido con fuga-gps.ts). Sin node_modules ni carpetas ocultas, que no se publican.
 */
export function fotosConUbicacion(dir: string): number {
  if (!existsSync(dir)) return 0;
  let n = 0;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const r = join(dir, e.name);
    if (e.isDirectory()) n += e.name === "node_modules" || e.name.startsWith(".") ? 0 : fotosConUbicacion(r);
    else if (/\.jpe?g$/i.test(e.name)) {
      try {
        if (leerFoto(r).gps) n++;
      } catch {}
    }
  }
  return n;
}

/** Todas las fotos de la carpeta de la web, por nombre de archivo (sin node_modules ni carpetas ocultas). */
function fotosPorNombre(carpeta: string): Map<string, string> {
  const m = new Map<string, string>();
  const ver = (d: string) => {
    for (const n of readdirSync(d, { withFileTypes: true })) {
      if (n.name === "node_modules" || n.name.startsWith(".")) continue;
      if (n.isDirectory()) ver(join(d, n.name));
      else if (ES_FOTO.test(n.name) && !m.has(n.name)) m.set(n.name, join(d, n.name));
    }
  };
  ver(carpeta);
  return m;
}

/** Ancho y alto como se ve la foto: si está guardada de lado (giro 5 a 8), se cambian. */
function comoSeVe(f: DatosFoto): DatosFoto {
  return f.giro >= 5 ? { ...f, ancho: f.alto, alto: f.ancho } : f;
}

/**
 * Ronda 3, idea 5: una foto que sustituye a otra con una forma muy distinta (una vertical del móvil
 * donde había una apaisada). El hueco de la web tiene la forma de la foto de antes, así que la nueva
 * se recortará (en el navegador, con object-fit, o al generarse la web, como hace Ajat) o se deformará.
 * Se calcula cuánto se perdería con recorte.ts, tomando la foto de antes como si fuera el hueco.
 */
export function avisosDeForma(cambios: Cambio[], antes: string, despues: string): Aviso[] {
  const avisos: Aviso[] = [];
  const cambiosDeFoto = cambios.filter((c) => typeof c.antes === "string" && typeof c.despues === "string" && ES_FOTO.test(c.antes) && ES_FOTO.test(c.despues) && c.antes !== c.despues);
  if (!cambiosDeFoto.length) return avisos;
  const fotosAntes = fotosPorNombre(antes);
  const fotosDespues = fotosPorNombre(despues);
  // el mismo campo en otro elemento de la lista: «obras.*.foto»
  const sitio = (c: Cambio) => `${c.archivo}:${c.ruta.map((p) => (typeof p === "number" ? "*" : p)).join(".")}`;
  for (const c of cambiosDeFoto) {
    // al cambiar el orden de una lista, la foto «nueva» ya estaba en un hueco igual (ronda 12)
    if (cambiosDeFoto.some((x) => x !== c && x.antes === c.despues && sitio(x) === sitio(c))) continue;
    const a = fotosAntes.get(c.antes.split("/").pop()!);
    const d = fotosDespues.get(c.despues.split("/").pop()!);
    if (!a || !d) continue; // la que falta ya la avisa comprobaciones.ts
    const vieja = comoSeVe(leerFoto(a)), nueva = comoSeVe(leerFoto(d));
    if (!vieja.ancho || !nueva.ancho) continue;
    // una miniatura (la que manda WhatsApp o sale al copiar de Google) en el hueco de una foto grande: estirada
    if (nueva.ancho < 300 && nueva.ancho * 3 <= vieja.ancho) {
      avisos.push({ grave: false, donde: c.etiqueta, que: `la foto nueva se verá borrosa: mide ${nueva.ancho} × ${nueva.alto} píxeles y la que había, ${vieja.ancho} × ${vieja.alto}`, hacer: "sube la foto original, no la miniatura (de 1200 píxeles de ancho o más)" });
      continue;
    }
    const oculto = parteOculta({ nw: nueva.ancho, nh: nueva.alto, w: vieja.ancho, h: vieja.alto, ajuste: "cover" });
    if (oculto <= LIMITE_RECORTE) continue;
    const forma = (f: DatosFoto) => (f.ancho > f.alto * 1.1 ? "apaisada" : f.alto > f.ancho * 1.1 ? "vertical" : "cuadrada");
    avisos.push({
      grave: false,
      donde: c.etiqueta,
      que: `la foto nueva es ${forma(nueva)} y la que había era ${forma(vieja)}: en ese hueco se cortará cerca del ${Math.round(oculto * 100)} % de la foto (o se verá deformada)`,
      hacer: `usa una foto ${forma(vieja)} como la anterior, o recórtala con esa forma antes de subirla`,
    });
  }
  return avisos;
}
