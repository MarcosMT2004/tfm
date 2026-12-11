// Pruebas de la plantilla de GitHub Actions del Guardián (npm test).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import YAML from "yaml";

const flujo = YAML.parse(readFileSync("plantillas/guardian.yml", "utf-8"));

test("plantilla (ronda 3, idea 4): espera a que el cliente acabe y solo revisa el último cambio de la sesión", () => {
  const esperar = flujo.jobs.esperar;
  assert.ok(esperar, "falta el trabajo «esperar»");
  assert.equal(esperar.outputs.ultimo, "${{ steps.mirar.outputs.ultimo }}");
  const paso = esperar.steps.find((s: any) => s.id === "mirar");
  assert.match(paso.run, /sleep/);
  assert.match(paso.run, /contenido/);
  assert.deepEqual([flujo.jobs.revisar.needs].flat(), ["esperar"]);
  assert.match(flujo.jobs.revisar.if, /needs\.esperar\.outputs\.ultimo == 'si'/);
  assert.ok(flujo.env.ESPERA_MINUTOS !== undefined);
});

test("plantilla (ronda 3, idea 9): el Guardián hace capturas y el correo las adjunta", () => {
  const pasos = flujo.jobs.revisar.steps;
  assert.match(pasos.find((s: any) => s.id === "guardian").run, /--capturas \.\.\/capturas/);
  assert.match(pasos.find((s: any) => s.name === "Correo al cliente").with.attachments, /capturas\/\*\.png/);
});
