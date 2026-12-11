import { test } from "node:test";
import assert from "node:assert/strict";
import { avisosDelDetector } from "./mensaje.js";

test("una foto que sale muy recortada es un aviso leve que dice qué foto y cuánto se pierde", () => {
  const p = { tipo: "foto-recortada", firma: "foto-recortada: inicio en movil (/img/cartel.jpg)", detalle: "/img/cartel.jpg · se corta el 68 % de la foto · index.html" };
  const a = avisosDelDetector([p], "", [{ etiqueta: "Foto de portada" } as any]);
  assert.equal(a.length, 1);
  assert.equal(a[0].grave, false);
  assert.match(a[0].que, /cartel\.jpg/);
  assert.match(a[0].que, /68 %/);
  assert.match(a[0].hacer, /apaisada|horizontal|recort/);
});
