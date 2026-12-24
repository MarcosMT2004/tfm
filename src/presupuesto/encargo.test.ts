// «Hoja de encargo» (ronda 14, función 3).
import { test } from "node:test";
import assert from "node:assert/strict";
import { htmlDelEncargo } from "./encargo.js";
import { htmlDeWebNueva } from "./nueva.js";

const d = { cliente: "Bar <Pepe>", marca: "Marcos", color: "#00463c", fecha: "2026-12-22T10:00:00Z", dias: 30, iva: 21, aCuenta: 50, rondas: 2, semanas: 3, cuota: 0, tipo: { nombre: "Restaurante", incluye: ["Carta con sus precios"], precio: 500 }, extras: [{ nombre: "Logo", precio: 50 }] };

test("el encargo dice lo mismo que el presupuesto: qué, cuánto y en qué pagos", () => {
  const e = htmlDelEncargo(d), p = htmlDeWebNueva(d);
  for (const x of ["665,50 €", "332,75 €"]) assert.ok(e.includes(x) && p.includes(x), x);
  for (const x of ["Bar &lt;Pepe&gt;", "carta con sus precios", "logo", "En 3 semanas", "2 rondas", "No hay cuota", "para que el cliente cambie"]) assert.ok(e.includes(x), x);
});

test("sin cliente, sin marca, de un solo pago o con cuota, las frases siguen teniendo sentido", () => {
  const e = htmlDelEncargo({ ...d, cliente: undefined, marca: undefined, aCuenta: 0, rondas: 1, semanas: 1, cuota: 30, extras: [] });
  assert.match(e, /Se paga al entregarla\./);
  assert.match(e, /En 1 semana,/);
  assert.match(e, /1 ronda de/);
  assert.match(e, /30,00 € al mes/);
  assert.doesNotMatch(e.slice(e.indexOf("<main")), /undefined|NaN|Además:/); // (sin las letras de arriba, que son un texto al azar)
});

test("el panel va con la web: no parece que se pierda al dejar la cuota", () => {
  const e = htmlDelEncargo({ ...d, cuota: 30 }), p = htmlDeWebNueva({ ...d, cuota: 30 });
  assert.doesNotMatch(e, /al mes por el panel/);
  assert.equal(p.match(/Un panel para que cambies tú/g)?.length, 1);
});

test("dice por cuánto tiempo y dónde es suya (si no, la ley lo deja en cinco años y en España) y qué pasa con la retención", () => {
  const e = htmlDelEncargo(d);
  assert.match(e, /en exclusiva, para cualquier país y por todo el tiempo que permite la ley/);
  assert.match(e, /retención de IRPF/);
});

test("no promete un diseño a medida: sale de un diseño ya hecho, con lo suyo", () => {
  assert.doesNotMatch(htmlDelEncargo(d) + htmlDeWebNueva(d), /no una plantilla/);
});

test("la cuota promete lo mismo en el presupuesto y en la hoja de encargo: un cambio pequeño al mes", () => {
  for (const hoja of [htmlDelEncargo({ ...d, cuota: 30 }), htmlDeWebNueva({ ...d, cuota: 30 })]) assert.match(hoja, /un cambio pequeño al mes/i);
  for (const hoja of [htmlDelEncargo(d), htmlDeWebNueva(d)]) assert.doesNotMatch(hoja, /un cambio pequeño al mes/i);
});
