// Pruebas de la mejora 2 de la segunda tanda (2026-12-16): arreglo con un clic.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buscarCorte, fotoAArreglar, frasesDelArreglo, huellaGit, textoRecortado } from "./arreglos.js";
import type { DatosFoto } from "./fotos.js";

test("textoRecortado: corta por palabras enteras, sin coma ni punto al final, y añade «…»", () => {
  assert.equal(textoRecortado("Pan de masa madre, recién hecho cada mañana", 5), "Pan de masa madre, recién…");
  assert.equal(textoRecortado("Pan de masa madre, recién hecho", 4), "Pan de masa madre…");
  assert.equal(textoRecortado("Pintura y Supercalifragilístico", 2), "Pintura…", "sin «y», «de», «la»… colgando");
  assert.equal(textoRecortado("Hola mundo", 2), "Hola mundo", "si cabe entero, no se toca");
});

test("textoRecortado por letras: para una sola palabra larga (un nombre pegado sin espacios)", () => {
  assert.equal(textoRecortado("Supercalifragilisticoespialidoso", 12, "letras"), "Supercalifra…");
  assert.equal(textoRecortado("Corto", 12, "letras"), "Corto");
});

const rompeDesde = (n: number) => async (k: number) => k >= n; // con n palabras o más, la web se rompe

test("buscarCorte: el mayor número de palabras que no rompe, con pocas pruebas", async () => {
  let pruebas = 0;
  const contar = (f: (k: number) => Promise<boolean>) => async (k: number) => (pruebas++, f(k));
  assert.equal(await buscarCorte(40, contar(rompeDesde(13)), 6), 12);
  assert.ok(pruebas <= 6, `como mucho 6 pruebas (hizo ${pruebas})`);
});

test("buscarCorte: si ni una palabra cabe, no hay arreglo; con pocas pruebas da lo mejor que ha visto", async () => {
  assert.equal(await buscarCorte(10, rompeDesde(1), 4), undefined);
  const k = await buscarCorte(100, rompeDesde(70), 2);
  assert.ok(k !== undefined && k < 70, `un corte que no rompe (${k})`);
});

const foto = (o: Partial<DatosFoto>): DatosFoto => ({ formato: "jpg", ancho: 1600, alto: 1200, giro: 1, gps: false, bytes: 400_000, ...o });

test("fotoAArreglar: ubicación, de lado o enorme se arreglan rehaciéndola; HEIC o una foto normal, no", () => {
  assert.deepEqual(fotoAArreglar(foto({ gps: true })), ["quitar la ubicación"]);
  assert.deepEqual(fotoAArreglar(foto({ giro: 6, ancho: 4032, alto: 3024, bytes: 12_000_000 })), ["ponerla derecha", "reducirla a 2000 píxeles"]);
  assert.deepEqual(fotoAArreglar(foto({})), []);
  assert.deepEqual(fotoAArreglar(foto({ formato: "heic", gps: true })), [], "Chrome no abre HEIC: no se puede rehacer");
});

test("rehacerFoto: deja una foto más pequeña, derecha y sin ubicación", async () => {
  const { rehacerFoto } = await import("./arreglos.js");
  const { leerFoto } = await import("./fotos.js");
  const { chromium } = await import("playwright");
  const dir = mkdtempSync(join(tmpdir(), "arreglo-foto-"));
  // una foto grande hecha en el navegador (3000 × 1000)
  const navegador = await chromium.launch();
  try {
    const page = await navegador.newPage({ viewport: { width: 3000, height: 1000 } });
    await page.setContent(`<body style="margin:0;background:linear-gradient(90deg,#c33,#36c)"></body>`);
    await page.screenshot({ path: join(dir, "grande.jpg"), type: "jpeg", quality: 95 });
  } finally {
    await navegador.close();
  }
  const r = await rehacerFoto(join(dir, "grande.jpg"), join(dir, "arreglada.jpg"));
  assert.ok(existsSync(join(dir, "arreglada.jpg")));
  const f = leerFoto(join(dir, "arreglada.jpg"));
  assert.deepEqual([f.formato, f.ancho, f.alto, f.giro, f.gps], ["jpg", 2000, 667, 1, false]);
  assert.deepEqual([r.ancho, r.alto], [2000, 667]);
});

test("huellaGit: la misma que da git (git hash-object) y frases con tamaños legibles", () => {
  assert.equal(huellaGit(Buffer.from("hola\n")), "5c1b14949828006ed75a3e8858957f86a2f7e2eb");
  const f = { archivo: "img/subidas/horno.jpg", que: ["reducirla a 2000 píxeles"], antes: { ancho: 4000, alto: 3000, bytes: 7_340_032 }, despues: { ancho: 2000, alto: 1500, bytes: 40_960 } };
  assert.deepEqual(frasesDelArreglo({ textos: [], fotos: [f] }), ["Rehacer la foto «horno.jpg»: reducirla a 2000 píxeles (7,0 MB → 40 KB)"]);
});

test("frasesDelArreglo: un dato repetido (ronda 8) no dice «recortar»", () => {
  assert.deepEqual(frasesDelArreglo({ textos: [{ etiqueta: "Pie › Texto", archivo: "pie.json", antes: "a", propuesto: "b", repetido: "el teléfono nuevo (611 222 333)" }], fotos: [] }), ["Poner el teléfono nuevo (611 222 333) también en «Pie › Texto»"]);
});
