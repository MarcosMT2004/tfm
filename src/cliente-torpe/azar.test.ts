// Pruebas de la comparación con el azar (npm test).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { azar, valorAlAzar } from "./azar.js";
import { comparar } from "./comparar.js";
import type { Resumen } from "./informe.js";

test("azar: la misma semilla da los mismos cambios", () => {
  const a = azar(7);
  const b = azar(7);
  const va = Array.from({ length: 50 }, () => valorAlAzar(a));
  const vb = Array.from({ length: 50 }, () => valorAlAzar(b));
  assert.deepEqual(va, vb);
  assert.notDeepEqual(va, Array.from({ length: 50 }, () => valorAlAzar(azar(8))));
  // en 50 valores salen varios tipos distintos
  assert.ok(new Set(va.map((v) => v[0])).size >= 5);
});

test("comparar: cuenta pares campo + rotura solo con cambios realistas", () => {
  const dir = mkdtempSync(join(tmpdir(), "comparar-"));
  const resumen = (causas: Resumen["causas"]): Resumen => ({ version: 1, web: "Prueba", copia: "x", fecha: "", campos: 3, probados: 10, realistas: 8, rompen: 4, rompenRealistas: 3, minutos: 1, causas });
  const escribir = (d: string, r: Resumen) => {
    mkdirSync(join(dir, d), { recursive: true });
    writeFileSync(join(dir, d, "resumen.json"), JSON.stringify(r));
  };
  escribir("web", resumen([
    { tipoCampo: "string", cambio: "vaciar", rotura: "no-publica", realista: true, campos: ["a", "b"], camposRealistas: ["a", "b"], ejemplo: "", detalle: "" },
    { tipoCampo: "string", cambio: "larguisimo", rotura: "se-sale", realista: false, campos: ["c"], camposRealistas: [], ejemplo: "", detalle: "" },
  ]));
  escribir("web-azar-1", resumen([{ tipoCampo: "string", cambio: "azar-vacio", rotura: "no-publica", realista: true, campos: ["a"], camposRealistas: ["a"], ejemplo: "", detalle: "" }]));
  escribir("web-azar-2", resumen([{ tipoCampo: "number", cambio: "azar-texto", rotura: "frenado", realista: true, campos: ["d"], camposRealistas: ["d"], ejemplo: "", detalle: "" }]));
  const c = comparar(join(dir, "web"))!;
  assert.equal(c.semillas, 2);
  assert.equal(c.torpe.pares, 2);
  assert.equal(c.torpe.graves, 2);
  assert.equal(c.azar.pares, 1);
  assert.deepEqual(c.soloAzar, ["d · frenado"]);
  assert.equal(c.exacto, true);
});
