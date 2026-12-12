// Pruebas de la nota SUS (cuestionario de usabilidad) para la prueba con usuarios (idea 8 de la ronda 4).
import { test } from "node:test";
import assert from "node:assert/strict";
import { notaSUS } from "./sus.js";

test("notaSUS: las impares suman (respuesta − 1), las pares (5 − respuesta), y el total se multiplica por 2,5", () => {
  assert.equal(notaSUS([5, 1, 5, 1, 5, 1, 5, 1, 5, 1]), 100);
  assert.equal(notaSUS([1, 5, 1, 5, 1, 5, 1, 5, 1, 5]), 0);
  assert.equal(notaSUS([3, 3, 3, 3, 3, 3, 3, 3, 3, 3]), 50);
  assert.equal(notaSUS([4, 2, 4, 1, 5, 2, 4, 2, 4, 2]), 80);
});

test("notaSUS: exige las 10 respuestas, del 1 al 5", () => {
  assert.throws(() => notaSUS([5, 1, 5]));
  assert.throws(() => notaSUS([6, 1, 5, 1, 5, 1, 5, 1, 5, 1]));
});
