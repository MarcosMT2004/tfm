// Pruebas de las fotos del cliente (npm test): ubicación GPS, HEIC, fotos de lado y fotos enormes.
// Las fotos se fabrican aquí byte a byte (solo la cabecera, que es lo que se lee), sin librerías.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { avisosDeFotos, avisosDeForma, fotosConUbicacion, leerFoto } from "./fotos.js";
import { conExif } from "../cliente-torpe/imagenes.js";

/** Una entrada de la tabla EXIF (12 bytes, orden «II»): etiqueta, tipo, cuántos y valor. */
function entrada(etiqueta: number, tipo: number, n: number, valor: number): Buffer {
  const b = Buffer.alloc(12);
  b.writeUInt16LE(etiqueta, 0);
  b.writeUInt16LE(tipo, 2);
  b.writeUInt32LE(n, 4);
  if (tipo === 3) b.writeUInt16LE(valor, 8);
  else b.writeUInt32LE(valor, 8);
  return b;
}
function tabla(entradas: Buffer[]): Buffer {
  const n = Buffer.alloc(2);
  n.writeUInt16LE(entradas.length);
  return Buffer.concat([n, ...entradas, Buffer.alloc(4)]); // 4 ceros: no hay más tablas
}

/** JPG mínimo: inicio, datos EXIF (giro y GPS si se piden), tamaño y final. */
function jpg(o: { ancho?: number; alto?: number; giro?: number; gps?: boolean } = {}): Buffer {
  const ent: Buffer[] = [];
  if (o.giro) ent.push(entrada(0x0112, 3, 1, o.giro));
  // la tabla principal empieza en el byte 8 del TIFF; la del GPS, justo detrás
  const tamPrincipal = 2 + 12 * (ent.length + (o.gps ? 1 : 0)) + 4;
  if (o.gps) ent.push(entrada(0x8825, 4, 1, 8 + tamPrincipal));
  let tiff = Buffer.concat([Buffer.from("II*\0", "binary"), Buffer.from([8, 0, 0, 0]), tabla(ent)]);
  if (o.gps) tiff = Buffer.concat([tiff, tabla([entrada(0x0001, 2, 2, 0x4e), entrada(0x0002, 5, 3, 0)])]); // «N» y latitud
  const app1 = Buffer.concat([Buffer.from("Exif\0\0", "binary"), tiff]);
  const lenApp1 = Buffer.alloc(2);
  lenApp1.writeUInt16BE(app1.length + 2);
  const sof = Buffer.alloc(17);
  sof.writeUInt16BE(17, 0);
  sof[2] = 8;
  sof.writeUInt16BE(o.alto ?? 600, 3);
  sof.writeUInt16BE(o.ancho ?? 800, 5);
  return Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe1]), lenApp1, app1, Buffer.from([0xff, 0xc0]), sof, Buffer.from([0xff, 0xd9])]);
}

function guardar(nombre: string, datos: Buffer): string {
  const dir = mkdtempSync(join(tmpdir(), "fotos-"));
  writeFileSync(join(dir, nombre), datos);
  return dir;
}

test("Fotos: lee el tamaño, el giro y si lleva ubicación GPS de un JPG", () => {
  const dir = guardar("a.jpg", jpg({ ancho: 4032, alto: 3024, giro: 6, gps: true }));
  assert.deepEqual(leerFoto(join(dir, "a.jpg")), { formato: "jpg", ancho: 4032, alto: 3024, giro: 6, gps: true, bytes: jpg({ ancho: 4032, alto: 3024, giro: 6, gps: true }).length });
  const limpio = guardar("b.jpg", jpg());
  assert.equal(leerFoto(join(limpio, "b.jpg")).gps, false);
  assert.equal(leerFoto(join(limpio, "b.jpg")).giro, 1);
});

test("Fotos: reconoce una foto de iPhone en HEIC aunque se llame .jpg", () => {
  const heic = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypheic\0\0\0\0mif1heic", "binary")]);
  const dir = guardar("IMG_0001.jpg", heic);
  assert.equal(leerFoto(join(dir, "IMG_0001.jpg")).formato, "heic");
});

test("Guardián: avisa sin frenar de una foto con ubicación GPS y frena una HEIC", () => {
  const dir = guardar("casa.jpg", jpg({ gps: true }));
  writeFileSync(join(dir, "iphone.heic"), Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypheic\0\0\0\0mif1heic", "binary")]));
  writeFileSync(join(dir, "normal.jpg"), jpg());
  const avisos = avisosDeFotos(["casa.jpg", "iphone.heic", "normal.jpg"], dir);
  assert.equal(avisos.length, 2);
  const gps = avisos.find((a) => a.donde.includes("casa.jpg"))!;
  assert.equal(gps.grave, false);
  assert.match(gps.que, /ubicación/);
  const heic = avisos.find((a) => a.donde.includes("iphone.heic"))!;
  assert.equal(heic.grave, true);
  assert.match(heic.que, /HEIC/);
});

test("Guardián: avisa de una foto de lado y de una foto enorme", () => {
  const dir = guardar("lado.jpg", jpg({ giro: 8 }));
  writeFileSync(join(dir, "enorme.jpg"), jpg({ ancho: 9000, alto: 6000 }));
  writeFileSync(join(dir, "derecha.jpg"), jpg({ giro: 1 }));
  const avisos = avisosDeFotos(["lado.jpg", "enorme.jpg", "derecha.jpg"], dir);
  assert.deepEqual(avisos.map((a) => [a.donde, a.grave]), [["Foto subida «lado.jpg»", false], ["Foto subida «enorme.jpg»", false]]);
  assert.match(avisos[0].que, /de lado/);
  assert.match(avisos[1].que, /9000 × 6000/);
});

test("Fotos: «conExif» pone a una foto la ubicación y el giro como lo haría un móvil (orden «MM»)", () => {
  const dir = guardar("movil.jpg", conExif(jpg({ ancho: 1200, alto: 900 }), { giro: 6, lat: 45.17, lon: 1.13 }));
  assert.deepEqual({ ...leerFoto(join(dir, "movil.jpg")), bytes: 0 }, { formato: "jpg", ancho: 1200, alto: 900, giro: 6, gps: true, bytes: 0 });
});

test("Fotos: una HEIC de verdad (hecha con un programa de fotos, no a mano) se reconoce", () => {
  assert.equal(leerFoto("src/guardian/fotos-de-prueba/iphone.heic").formato, "heic");
});

// ronda 3, idea 5: la foto nueva con otra forma que la que sustituye (la web la recorta al generarse, como Ajat)
function pngDeMentira(ruta: string, ancho: number, alto: number) {
  const b = Buffer.alloc(33);
  Buffer.from("89504e470d0a1a0a0000000d49484452", "hex").copy(b, 0);
  b.writeUInt32BE(ancho, 16);
  b.writeUInt32BE(alto, 20);
  writeFileSync(ruta, b);
}

test("cambiar una portada apaisada por una vertical avisa de cuánto se perderá", () => {
  const antes = mkdtempSync(join(tmpdir(), "forma-antes-"));
  const despues = mkdtempSync(join(tmpdir(), "forma-despues-"));
  for (const d of [antes, despues]) mkdirSync(join(d, "img"));
  pngDeMentira(join(antes, "img/portada.png"), 1600, 900);
  pngDeMentira(join(despues, "img/portada.png"), 1600, 900);
  pngDeMentira(join(despues, "img/movil.png"), 900, 1600);
  const cambio = { archivo: "datos.json", formato: "json", ruta: ["foto"], etiqueta: "Inicio › Foto", antes: "portada.png", despues: "/img/movil.png" } as any;
  const a = avisosDeForma([cambio], antes, despues);
  assert.equal(a.length, 1);
  assert.equal(a[0].grave, false);
  assert.equal(a[0].donde, "Inicio › Foto");
  assert.match(a[0].que, /68 %/);
});

test("cambiar una portada por otra con la misma forma no avisa", () => {
  const antes = mkdtempSync(join(tmpdir(), "forma-antes-"));
  const despues = mkdtempSync(join(tmpdir(), "forma-despues-"));
  pngDeMentira(join(antes, "a.png"), 1600, 900);
  pngDeMentira(join(despues, "b.png"), 1200, 700);
  const cambio = { archivo: "datos.json", formato: "json", ruta: ["foto"], etiqueta: "Inicio › Foto", antes: "a.png", despues: "b.png" } as any;
  assert.equal(avisosDeForma([cambio], antes, despues).length, 0);
});

test("una foto del móvil guardada de lado (giro 6) cuenta con su forma real, vertical, al compararla", () => {
  // los píxeles están en 4032 × 3024 (apaisada), pero el móvil la enseña vertical (giro 6)
  const antes = mkdtempSync(join(tmpdir(), "forma-antes-"));
  const despues = mkdtempSync(join(tmpdir(), "forma-despues-"));
  pngDeMentira(join(antes, "portada.png"), 1600, 900);
  writeFileSync(join(despues, "movil.jpg"), jpg({ ancho: 4032, alto: 3024, giro: 6 }));
  const cambio = { archivo: "datos.json", formato: "json", ruta: ["foto"], etiqueta: "Inicio › Foto", antes: "portada.png", despues: "movil.jpg" } as any;
  const a = avisosDeForma([cambio], antes, despues);
  assert.equal(a.length, 1);
  assert.match(a[0].que, /es vertical/);
});

test("una foto con los datos EXIF cortados (el móvil o un programa los dejó a medias) se lee igual, sin romper el Guardián", () => {
  // APP1 «Exif» con solo 4 bytes de TIFF: no hay ni la posición de la primera tabla
  const roto = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0x00, 0x0c]), Buffer.from("Exif\0\0II*\0", "binary"), Buffer.from([0xff, 0xd9])]);
  const dir = guardar("rota.jpg", roto);
  const f = leerFoto(join(dir, "rota.jpg"));
  assert.equal(f.formato, "jpg");
  assert.equal(f.giro, 1);
  assert.equal(f.gps, false);
});

test("fotosConUbicacion: cuenta las fotos de la web generada que aún llevan la ubicación (Ampliación 4: avisar solo si llega)", () => {
  const dir = mkdtempSync(join(tmpdir(), "salida-"));
  mkdirSync(join(dir, "img"));
  mkdirSync(join(dir, "node_modules"));
  writeFileSync(join(dir, "img/con.jpg"), jpg({ gps: true }));
  writeFileSync(join(dir, "img/sin.jpg"), jpg({ gps: false }));
  writeFileSync(join(dir, "node_modules/otra.jpg"), jpg({ gps: true })); // no se publica
  assert.equal(fotosConUbicacion(dir), 1);
  assert.equal(fotosConUbicacion(join(dir, "no-existe")), 0);
});

test("cambiar el orden de una lista no avisa: esas fotos ya se veían en huecos iguales", () => {
  const [antes, despues] = [mkdtempSync(join(tmpdir(), "forma-antes-")), mkdtempSync(join(tmpdir(), "forma-despues-"))];
  for (const d of [antes, despues]) {
    pngDeMentira(join(d, "a.png"), 1600, 900);
    pngDeMentira(join(d, "b.png"), 900, 1600);
  }
  const cambio = (i: number, a: string, b: string) => ({ archivo: "datos.json", formato: "json", ruta: ["obras", i, "foto"], etiqueta: `Obras (nº ${i + 1}) › Foto`, antes: a, despues: b }) as any;
  assert.deepEqual(avisosDeForma([cambio(0, "a.png", "b.png"), cambio(1, "b.png", "a.png")], antes, despues), []);
  const suelta = { ...cambio(0, "a.png", "b.png"), ruta: ["portada"] };
  assert.equal(avisosDeForma([suelta, cambio(1, "b.png", "a.png")], antes, despues).length, 2, "si va a otro sitio de la web, sí");
});

test("una miniatura donde había una foto grande avisa de que se verá borrosa (webs nuevas, 22-12)", () => {
  const ver = (ancho: number, alto: number, anchoAntes = 1200, altoAntes = 800) => {
    const [antes, despues] = [mkdtempSync(join(tmpdir(), "fa-")), mkdtempSync(join(tmpdir(), "fd-"))];
    writeFileSync(join(antes, "vieja.jpg"), jpg({ ancho: anchoAntes, alto: altoAntes }));
    writeFileSync(join(despues, "nueva.jpg"), jpg({ ancho, alto }));
    return avisosDeForma([{ archivo: "a.json", formato: "json", ruta: ["foto"], etiqueta: "Inicio › Foto", antes: "vieja.jpg", despues: "nueva.jpg" }], antes, despues);
  };
  const [a] = ver(60, 40);
  assert.equal(a.grave, false);
  assert.match(a.que, /borrosa.*60 × 40/);
  assert.equal(ver(800, 533).length, 0);
  assert.equal(ver(60, 40, 120, 80).length, 0); // la que había también era pequeña: es un icono
});
