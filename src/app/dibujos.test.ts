// Pruebas de los dibujos de las pantallas vacías (hechos con Higgsfield, ver DESIGN.md).
import { test } from "node:test";
import assert from "node:assert/strict";
import { DIBUJOS, vacio } from "./vista.js";

test("vacio: con dibujo, lo mete dentro como SVG decorativo (lo ignoran los lectores de pantalla)", () => {
  const h = String(vacio("Todavía no hay ninguna web", "Añade la primera.", ["/anadir", "Añadir web"], "sin-webs"));
  assert.match(h, /<div class="estado-vacio con-dibujo">/);
  assert.match(h, /<svg[^>]*class="dibujo"[^>]*aria-hidden="true"/);
  assert.match(h, /class="ojo"/); // el punto lima, el único color
  assert.ok(h.indexOf("<svg") < h.indexOf("<h2>"), "el dibujo va antes del título");
});

test("vacio: sin dibujo, queda como antes", () => {
  const h = String(vacio("Nada", "Texto"));
  assert.equal(h, '<div class="estado-vacio"><h2>Nada</h2><p>Texto</p></div>');
});

test("cada dibujo existe, es pequeño y no trae nada que se ejecute", () => {
  for (const nombre of DIBUJOS) {
    const h = String(vacio("t", "x", undefined, nombre));
    assert.match(h, /<svg/, nombre);
    assert.ok(h.length < 3000, `${nombre} pesa demasiado`);
    assert.doesNotMatch(h, /<script|on\w+=|href=/i, nombre);
  }
});
