import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Revision } from "./evaluar.js";
import { cambiarCallado, guardarRevision, leerCallados, revisables, ultimas } from "./guardar.js";
import { repartir } from "./informe.js";

const r = (fecha: string, ...claves: string[]): Revision => ({ url: "https://bar.es/", fecha, paginas: 1, hallazgos: claves.map((clave) => ({ clave, grave: false, que: clave, arreglo: "" })), bien: [], sinMirar: [], textos: {} });
const BAR = { id: "bar", nombre: "Bar", tipo: "cliente" as const, url: "https://bar.es/" };

test("revisables: nunca las webs de otras personas ni las que no tienen dirección", () => {
  assert.deepEqual(revisables([BAR, { ...BAR, id: "ajena", tipo: "ajena" }, { ...BAR, id: "sin", url: undefined }]).map((w) => w.id), ["bar"]);
});

test("ultimas: repetirla el mismo día la compara con la de la semana anterior; «Ya lo sé» la aparta", () => {
  const c = mkdtempSync(join(tmpdir(), "rev-")), callados = join(c, "datos", "callados.json");
  guardarRevision("bar", r("2026-12-14T09:00:00Z", "a", "b", "c"), c);
  guardarRevision("bar", r("2026-12-21T09:00:00Z", "a"), c);
  guardarRevision("bar", r("2026-12-21T12:00:00Z", "a", "b", "nuevo"), c);
  cambiarCallado("bar", "b", callados);
  const [w] = ultimas([BAR], c, callados);
  const x = repartir(w);
  assert.deepEqual([x.nuevos, x.siguen, x.arreglados, x.callados].map((l) => l.map((h) => h.clave).join()), ["nuevo", "a", "c", "b"]);
  cambiarCallado("bar", "b", callados);
  assert.deepEqual(leerCallados(callados).bar, []);
});
