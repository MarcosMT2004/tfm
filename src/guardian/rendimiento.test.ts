// Pruebas de la mejora 4 de la segunda tanda (2026-12-16): velocidad y Google en cada cambio.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { avisosDeRendimiento, medirPagina, type Medida } from "./rendimiento.js";

const base: Medida = { bytes: 400_000, archivos: 12, titulo: "Panadería Luna · Pan de masa madre", descripcion: "Pan de masa madre cada mañana", h1: 1, fotosSinAlt: 0, idioma: "es" };

test("avisosDeRendimiento: si la página pesa mucho más, avisa con los MB (leve, no frena)", () => {
  const a = avisosDeRendimiento(base, { ...base, bytes: 6_400_000, archivos: 13 });
  assert.equal(a.length, 1);
  assert.equal(a[0].grave, false);
  assert.match(a[0].que, /pasa de 391 KB a 6,1 MB/);
});

test("avisosDeRendimiento: un poco más de peso, o menos, no es aviso", () => {
  assert.deepEqual(avisosDeRendimiento(base, { ...base, bytes: 460_000 }), []);
  assert.deepEqual(avisosDeRendimiento(base, { ...base, bytes: 100_000 }), []);
});

test("avisosDeRendimiento: lo que empeora para Google: título, descripción, H1 y fotos sin descripción", () => {
  const a = avisosDeRendimiento(base, { ...base, titulo: "", descripcion: "", h1: 0, fotosSinAlt: 2 });
  const que = a.map((x) => x.que).join(" | ");
  assert.equal(a.length, 4, que);
  assert.match(que, /título/);
  assert.match(que, /descripción/);
  assert.match(que, /título principal/);
  assert.match(que, /2 fotos nuevas sin descripción/);
  assert.ok(a.every((x) => !x.grave));
});

test("avisosDeRendimiento: lo que ya estaba mal antes no se repite; un título que pasa de 65 letras sí avisa", () => {
  const mal = { ...base, descripcion: "", fotosSinAlt: 3 };
  assert.deepEqual(avisosDeRendimiento(mal, { ...mal }), []);
  const largo = avisosDeRendimiento(base, { ...base, titulo: "Panadería Luna · Pan de masa madre, bollería y café de especialidad en el centro" });
  assert.match(largo[0].que, /Google lo cortará/);
});

test("medirPagina: cuenta todo lo que baja, también las fotos que tardan, y siempre lo mismo (mes simulado del 23-12)", async () => {
  // una foto que carga al bajar y tarda segundo y medio (GitHub, o un ordenador ocupado)
  const lenta = createServer((_, res) => setTimeout(() => res.end(Buffer.alloc(200_000)), 1500)).listen(0);
  const dir = mkdtempSync(join(tmpdir(), "peso-"));
  try {
    const html = `<!doctype html><h1>Hola</h1><img alt="" src="a.jpg"><img alt="" src="b.jpg"><img alt="" src="c.jpg"><div style="height:9000px"></div><img loading="lazy" alt="" width="100" height="100" src="http://127.0.0.1:${(lenta.address() as any).port}/foto.jpg">`;
    writeFileSync(join(dir, "index.html"), html);
    for (const f of "abc") writeFileSync(join(dir, `${f}.jpg`), Buffer.alloc(150_000));
    const veces = [await medirPagina(dir, "index.html"), await medirPagina(dir, "index.html"), await medirPagina(dir, "index.html")];
    assert.deepEqual(veces.map((v) => v.bytes), Array(3).fill(html.length + 450_000 + 200_000));
  } finally {
    lenta.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
