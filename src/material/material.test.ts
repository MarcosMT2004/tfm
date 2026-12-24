// «Lo que falta del cliente» (ronda 13, función 3).
import { test } from "node:test";
import assert from "node:assert/strict";
import { cambiarCosa, diasEsperando, LISTAS, mensaje, nuevoEncargo, porOrden } from "./material.js";

const DIA0 = "2026-12-01T10:00:00Z", HOY = Date.parse("2026-12-13T10:00:00Z");

test("cada tipo de web pide lo suyo, y todas las fotos, los textos y los datos legales", () => {
  for (const [tipo, cosas] of Object.entries(LISTAS)) {
    assert.equal(new Set(cosas).size, cosas.length, tipo);
    for (const x of [/fotos/i, /legal/i]) assert.ok(cosas.some((c) => x.test(c)), `${tipo}: ${x}`);
  }
  assert.ok(LISTAS["Restaurante"].some((c) => /alérgenos/.test(c)));
});

test("el primer mensaje lo pide todo; el recordatorio, solo lo que falta y da las gracias por lo que llegó", () => {
  let e = nuevoEncargo("Bar Olmo", "Restaurante", [], DIA0);
  assert.equal(e.id, "bar-olmo");
  const primero = mensaje(e);
  for (const c of e.cosas) assert.ok(primero.includes(c.que));
  e = { ...cambiarCosa(e, 0, DIA0), pedido: DIA0 };
  const otra = mensaje(e);
  assert.ok(!otra.split("falta")[1].includes(e.cosas[0].que) && /gracias/i.test(otra));
  for (let i = 1; i < e.cosas.length - 1; i++) e = cambiarCosa(e, i, DIA0);
  assert.match(mensaje(e), /solo me falta una cosa/i);
  assert.match(mensaje(cambiarCosa(e, e.cosas.length - 1, DIA0)), /lo tengo todo/i);
});

test("los días se cuentan desde la última vez que se pidió, y quien más espera va primero", () => {
  const a = { ...nuevoEncargo("A", "Web básica", [], DIA0), pedido: DIA0 };
  const b = { ...nuevoEncargo("B", "Web básica", ["a"], DIA0), pedido: DIA0, avisado: "2026-12-11T10:00:00Z" };
  const sinPedir = nuevoEncargo("C", "Web básica", [], DIA0);
  assert.equal(diasEsperando(a, HOY), 12);
  assert.equal(diasEsperando(b, HOY), 2);
  assert.equal(diasEsperando(sinPedir, HOY), undefined);
  assert.deepEqual(porOrden([b, a, sinPedir], HOY).map((e) => e.nombre), ["C", "A", "B"]);
});

test("dos clientes con el mismo nombre no se pisan, y marcar dos veces lo deja como estaba", () => {
  const e = nuevoEncargo("Bar Olmo", "Una página", ["bar-olmo"], DIA0);
  assert.notEqual(e.id, "bar-olmo");
  assert.deepEqual(cambiarCosa(cambiarCosa(e, 1, DIA0), 1, DIA0), e);
});

test("se pide lo que hace falta para dar el panel, y el primer mensaje dice cuándo empieza a contar el plazo", () => {
  for (const [tipo, cosas] of Object.entries(LISTAS)) for (const x of [/redes/i, /correo con el que entrarás en tu panel/, /permiso/i]) assert.ok(cosas.some((c) => x.test(c)), `${tipo}: ${x}`);
  assert.match(mensaje(nuevoEncargo("Bar Olmo", "Restaurante", [], DIA0)), /El plazo empieza a contar cuando lo tenga todo/);
});
