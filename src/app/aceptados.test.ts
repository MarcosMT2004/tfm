// Pruebas de la mejora 3 de la ronda 6 (2026-12-16): «Está bien así».
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { aceptar, estaAceptado, firmaAviso, leerAceptados, quitarAceptado, separarAceptados } from "./aceptados.js";

const archivo = () => join(mkdtempSync(join(tmpdir(), "aceptados-")), "aceptados.json");
const foto = { grave: false, donde: "Portada › Foto", que: "la foto nueva se recorta por los lados (2,1 veces más ancha)", hacer: "Súbela más cuadrada" };

test("firmaAviso: dónde y qué, tal cual (otra foto con otras medidas es otro aviso)", () => {
  assert.equal(firmaAviso(foto), "Portada › Foto · la foto nueva se recorta por los lados (2,1 veces más ancha)");
});

test("aceptar: ese aviso leve deja de salir en esa web (y solo en esa); se puede volver a pedir", () => {
  const f = archivo();
  aceptar("panaderia", foto, f);
  assert.ok(estaAceptado("panaderia", foto, f));
  assert.ok(!estaAceptado("otra-web", foto, f), "en otra web sigue avisando");
  assert.ok(!estaAceptado("panaderia", { ...foto, que: "la foto nueva se recorta por los lados (3 veces más ancha)" }, f), "otra foto, otro aviso");
  assert.equal(leerAceptados(f).panaderia[firmaAviso(foto)].fecha.length, 24);
  quitarAceptado("panaderia", firmaAviso(foto), f);
  assert.ok(!estaAceptado("panaderia", foto, f));
});

test("aceptar: un aviso grave no se puede dar por bueno", () => {
  const f = archivo();
  assert.throws(() => aceptar("panaderia", { ...foto, grave: true }, f), /grave/);
});

test("separarAceptados: los avisos que siguen y los que ya diste por buenos", () => {
  const f = archivo();
  const otro = { grave: false, donde: "La web publicada", que: "un enlace a otra web ya no funciona: https://x.example/ (da error 404)", hacer: "" };
  aceptar("panaderia", otro, f);
  const { siguen, aceptados } = separarAceptados("panaderia", [foto, otro, { ...foto, grave: true }], f);
  assert.equal(siguen.length, 2);
  assert.deepEqual(aceptados, [otro]);
});
