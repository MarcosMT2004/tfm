// Pruebas de la idea 1 (npm test): mapa «qué campo sale dónde» y manual del panel para el cliente.
import { test } from "node:test";
import assert from "node:assert/strict";
import { limiteEnPalabras, manualHtml, marcasEnTexto, queEs } from "./mapa.js";

test("limiteEnPalabras: el límite de cada campo, como se lo diría al cliente", () => {
  assert.equal(limiteEnPalabras({ name: "t", type: "string", required: true, options: { maxlength: 48 } }), "obligatorio · como mucho 48 letras");
  assert.equal(limiteEnPalabras({ name: "f", type: "image", options: { maxsize: "5MB" } }), "la foto puede pesar hasta 5MB");
  assert.equal(limiteEnPalabras({ name: "s", type: "select", options: { values: ["a", { value: "b" }] } }), "una de estas: a, b");
  assert.equal(limiteEnPalabras({ name: "n", type: "number", options: { min: 1, max: 10 } }), "un número entre 1 y 10");
  assert.equal(limiteEnPalabras({ name: "x", type: "string" }), "");
});

test("queEs: el tipo de campo en palabras normales", () => {
  assert.equal(queEs({ name: "t", type: "string" }), "Texto corto");
  assert.equal(queEs({ name: "t", type: "rich-text" }), "Texto con formato (negritas, enlaces…)");
  assert.equal(queEs({ name: "f", type: "image", list: true }), "Varias fotos");
});

test("marcasEnTexto: qué marcas (Mk12) salen en un texto", () => {
  assert.deepEqual(marcasEnTexto("Il muro Mk3 · Danzante Mk12 · Mk3"), [3, 12]);
  assert.deepEqual(marcasEnTexto("Mk123abc"), []); // no es una marca: va pegada a otra palabra
});

test("manualHtml: una ficha por campo, con su captura o «no se ve en la web»", () => {
  const html = manualHtml("Web de prueba", [
    { seccion: "Pintura", campos: [
      { etiqueta: "Título", que: "Texto corto", limite: "como mucho 48 letras", donde: [{ pagina: "pintura.html", captura: "c1.png" }] },
      { etiqueta: "Ancla", que: "Texto corto", limite: "", donde: [] },
      { etiqueta: "Texto para Google", que: "Texto corto", limite: "", donde: [], escondido: true },
    ] },
  ]);
  assert.match(html, /<h2>Pintura<\/h2>/);
  assert.match(html, /<h3>Título<\/h3>/);
  assert.match(html, /como mucho 48 letras/);
  assert.match(html, /<img src="c1.png"/);
  assert.match(html, /No se ve en la web/);
  assert.match(html, /no se ve a simple vista/);
  assert.match(html, /IBM Plex Sans/);
});
