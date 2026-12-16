// Pruebas de la mejora 7 de la ronda 6 (2026-12-16): frases que no pueden faltar.
import { test } from "node:test";
import assert from "node:assert/strict";
import { frasesQueFaltan, paginaDelAlojamiento } from "./frases.js";

test("paginaDelAlojamiento: reconoce las páginas de cuenta suspendida, dominio a la venta o servidor vacío", () => {
  assert.match(paginaDelAlojamiento("<html><title>Account Suspended</title><body>This Account has been suspended.</body></html>")!, /Account Suspended/i);
  assert.match(paginaDelAlojamiento("<h1>Este dominio está a la venta</h1>")!, /a la venta/);
  assert.match(paginaDelAlojamiento("<title>Welcome to nginx!</title>")!, /nginx/);
  assert.match(paginaDelAlojamiento("<title>Index of /</title>")!, /Index of/);
  assert.equal(paginaDelAlojamiento("<title>Panadería Ana</title><p>Pan de leña desde 1950</p>"), undefined);
});

test("frasesQueFaltan: sin mayúsculas ni tildes; también enlaces (tel:, mailto:, wa.me)", () => {
  const paginas = ['<h1>Víctor Corts</h1><a href="tel:+34600000000">Llámame</a>', "<p>Reserva tu mesa</p>"];
  assert.deepEqual(frasesQueFaltan(paginas, ["VICTOR CORTS", "reserva tu mesa", "tel:", "Pedir cita"]), ["Pedir cita"]);
  assert.deepEqual(frasesQueFaltan(paginas, ["mailto:"]), ["mailto:"]);
});

test("frasesPerdidas (Guardián): solo las que estaban antes del cambio y ya no están", async () => {
  const { frasesPerdidas } = await import("./frases.js");
  assert.deepEqual(frasesPerdidas("Bar Pepe · Reservar mesa · 600 000 000", "Bar Pepe · 600 000 000", ["reservar", "Bar Pepe", "Carta"]), ["reservar"]);
});
