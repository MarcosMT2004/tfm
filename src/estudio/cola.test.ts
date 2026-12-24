import { test } from "node:test";
import assert from "node:assert/strict";
import { pasar } from "./cola.js";

const nunca = () => false;
test("cola: un guardado suelto se publica sin la espera de 3 minutos", () => {
  assert.deepEqual(pasar([0], "antes", nunca), { tardan: [270], minutos: 5 });
  assert.deepEqual(pasar([0], "ahora", nunca), { tardan: [80], minutos: 2 });
});
test("cola: si se frena, espera; y si guarda otra cosa, se revisa todo junto", () => {
  assert.deepEqual(pasar([0], "ahora", () => true), { tardan: [200], minutos: 4 });
  assert.deepEqual(pasar([0, 90], "ahora", (i) => i === 0), { tardan: [85], minutos: 4 });
  assert.equal(pasar([0, 20, 40], "ahora", nunca).tardan.length, 2); // el de en medio se queda por el camino
});
