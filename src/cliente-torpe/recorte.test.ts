import { test } from "node:test";
import assert from "node:assert/strict";
import { parteOculta, fotosRecortadas } from "./recorte.js";

test("una foto apaisada en una caja cuadrada con «cover» pierde los lados", () => {
  // 1600×900 en 300×300: se escala a 533×300 y se ven 300 de 533 → se oculta el 44 %
  assert.equal(Math.round(parteOculta({ nw: 1600, nh: 900, w: 300, h: 300, ajuste: "cover" }) * 100), 44);
});

test("con la misma forma que la caja no se pierde nada", () => {
  assert.equal(parteOculta({ nw: 1600, nh: 900, w: 320, h: 180, ajuste: "cover" }), 0);
});

test("con «contain» o sin ajuste no se recorta (se encoge o se deforma, pero se ve entera)", () => {
  assert.equal(parteOculta({ nw: 900, nh: 1600, w: 300, h: 300, ajuste: "contain" }), 0);
  assert.equal(parteOculta({ nw: 900, nh: 1600, w: 300, h: 300, ajuste: "fill" }), 0);
});

test("solo cuenta las fotos que pierden más del 40 %", () => {
  const vertical = { src: "img/nueva.jpg", nw: 900, nh: 1600, w: 400, h: 225, ajuste: "cover" }; // se escala a 400×711 y se ven 225 → 68 %
  const apaisada = { src: "img/vieja.jpg", nw: 1600, nh: 900, w: 400, h: 225, ajuste: "cover" };
  const r = fotosRecortadas([vertical, apaisada]);
  assert.equal(r.length, 1);
  assert.equal(r[0].src, "img/nueva.jpg");
  assert.equal(r[0].oculto, 68);
});
