// Pruebas de la mejora 1 de la segunda tanda (2026-12-16): vista previa con lo que cambia recuadrado.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { unirCercanas, zonasCambiadas } from "./comparar.js";

// rejilla de 6 × 4 celdas: 1 = esa celda cambia
const rejilla = (filas: string[]) => ({ ancho: filas[0].length, alto: filas.length, celdas: filas.join("").split("").map((c) => c === "1") });

test("zonasCambiadas: junta las celdas que se tocan en un recuadro, y separa las que no", () => {
  const r = rejilla(["110000", "110000", "000001", "000001"]);
  assert.deepEqual(zonasCambiadas(r.celdas, r.ancho, r.alto), [
    { x: 0, y: 0, ancho: 2, alto: 2 },
    { x: 5, y: 2, ancho: 1, alto: 2 },
  ]);
});

test("zonasCambiadas: nada cambia → ningún recuadro; cambios en diagonal cuentan como la misma zona", () => {
  const nada = rejilla(["000", "000"]);
  assert.deepEqual(zonasCambiadas(nada.celdas, nada.ancho, nada.alto), []);
  const diagonal = rejilla(["100", "010", "001"]);
  assert.deepEqual(zonasCambiadas(diagonal.celdas, diagonal.ancho, diagonal.alto), [{ x: 0, y: 0, ancho: 3, alto: 3 }]);
});

test("compararCapturas: marca lo que cambia entre dos capturas y deja comparacion.png", async () => {
  const { chromium } = await import("playwright");
  const { compararCapturas } = await import("./comparar.js");
  const dir = mkdtempSync(join(tmpdir(), "comparar-"));
  const navegador = await chromium.launch();
  try {
    const page = await navegador.newPage({ viewport: { width: 390, height: 600 } });
    const pagina = (texto: string) => `<body style="margin:0;font:20px sans-serif"><h1 style="margin:20px">Panadería Luna</h1><p style="margin:300px 20px 0">${texto}</p></body>`;
    await page.setContent(pagina("Abrimos a las 8"));
    await page.screenshot({ path: join(dir, "antes.png") });
    await page.setContent(pagina("Abrimos a las 9 de la mañana"));
    await page.screenshot({ path: join(dir, "despues.png") });
  } finally {
    await navegador.close();
  }
  const r = await compararCapturas(join(dir, "antes.png"), join(dir, "despues.png"), join(dir, "comparacion.png"));
  assert.ok(existsSync(join(dir, "comparacion.png")));
  assert.equal(r.zonas.length, 1, "solo cambia la frase de abajo");
  const z = r.zonas[0];
  assert.ok(z.y > 250 && z.y < 380, `el recuadro debería estar sobre la frase (y=${z.y})`);
});

test("unirCercanas: dos líneas del mismo párrafo son un solo recuadro; dos cosas lejos, dos", () => {
  const linea1 = { x: 30, y: 240, ancho: 330, alto: 30 };
  const linea2 = { x: 30, y: 280, ancho: 90, alto: 30 };
  const lejos = { x: 30, y: 700, ancho: 100, alto: 20 };
  assert.deepEqual(unirCercanas([linea1, linea2, lejos], 24), [{ x: 30, y: 240, ancho: 330, alto: 70 }, lejos]);
});
