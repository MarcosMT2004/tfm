// Errores de verdad sacados del historial de webs públicas (23-12). npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { claseDe } from "./correcciones.js";

test("claseDe: de qué iba cada arreglo", () => {
  assert.equal(claseDe("Un nuevo tamplate para ti", "Un nuevo template para ti"), "una letra o una tilde");
  assert.equal(claseDe("Ver [carta](/menu/)", "Ver [carta](/carta/)"), "enlace, foto o dirección");
  assert.equal(claseDe("date: 2021-01-24", "date: 2022-01-24"), "número o fecha");
  assert.equal(claseDe("title: Fiesta", "title:  Fiesta"), "espacios o saltos de línea");
  assert.equal(claseDe("Hola a todos los socios", "Hola a todos"), "sobraba un trozo");
  assert.equal(claseDe("Firma: la directiva", "Firma: comisión organizadora"), "otras palabras o datos");
});
