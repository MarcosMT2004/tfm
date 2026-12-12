// Si se baja código nuevo (git pull) con la app abierta, la app lo avisa: el HTML sale del proceso
// viejo y el CSS del disco, y la mezcla puede romper la pantalla (pasó el 12-12-2026: menú sin pegar).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, utimesSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { vigilarCodigo, lineaReiniciar } from "./version.js";

test("vigilarCodigo: avisa solo cuando cambia un archivo de código después de arrancar", () => {
  const dir = mkdtempSync(join(tmpdir(), "version-"));
  writeFileSync(join(dir, "a.ts"), "1");
  const cambiado = vigilarCodigo(dir, 0);
  assert.equal(cambiado(), false);
  const futuro = new Date(Date.now() + 60_000);
  writeFileSync(join(dir, "nota.md"), "no es código");
  utimesSync(join(dir, "nota.md"), futuro, futuro);
  assert.equal(cambiado(), false);
  writeFileSync(join(dir, "a.ts"), "2");
  utimesSync(join(dir, "a.ts"), futuro, futuro);
  assert.equal(cambiado(), true);
});

test("lineaReiniciar: dice qué hacer en palabras normales", () => {
  assert.match(lineaReiniciar(), /npm run app/);
  assert.match(lineaReiniciar(), /role="status"/);
});
