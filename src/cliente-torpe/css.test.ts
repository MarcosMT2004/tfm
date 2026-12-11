// Pruebas de la idea 2 (npm test): CSS «a prueba de clientes», solo en lo que el cliente puede cambiar.
import { test } from "node:test";
import assert from "node:assert/strict";
import { riesgos } from "./css.js";

const texto = { tag: "h2", overflowWrap: "normal", wordBreak: "normal", whiteSpace: "normal", textOverflow: "clip", enFlex: false };

test("riesgos: un texto que no parte palabras largas (un correo se saldrá)", () => {
  assert.deepEqual(riesgos(texto).map((r) => r.tipo), ["palabra-larga"]);
  assert.match(riesgos(texto)[0].arreglo, /overflow-wrap: anywhere/);
  assert.deepEqual(riesgos({ ...texto, overflowWrap: "anywhere" }), []);
  assert.deepEqual(riesgos({ ...texto, wordBreak: "break-all" }), []);
  assert.deepEqual(riesgos({ ...texto, overflowWrap: "break-word" }), []);
  // dentro de una fila flexible o una rejilla, «break-word» no basta (no cambia el ancho mínimo)
  assert.deepEqual(riesgos({ ...texto, overflowWrap: "break-word", enFlex: true }).map((r) => r.tipo), ["palabra-larga"]);
});

test("riesgos: un texto que no salta de línea, salvo que se corte con «…» a propósito", () => {
  assert.deepEqual(riesgos({ ...texto, overflowWrap: "anywhere", whiteSpace: "nowrap" }).map((r) => r.tipo), ["una-linea"]);
  assert.deepEqual(riesgos({ ...texto, overflowWrap: "anywhere", whiteSpace: "nowrap", textOverflow: "ellipsis" }), []);
});

test("riesgos: una foto que se deforma si el cliente sube otra con otra forma", () => {
  const foto = { tag: "img", objectFit: "fill", aspectRatio: "auto", altoFijo: false, anchoFijo: true, ratioFoto: 1.5 };
  assert.deepEqual(riesgos(foto), []); // ancho fijo y alto libre: la foto manda su forma
  assert.deepEqual(riesgos({ ...foto, altoFijo: true }).map((r) => r.tipo), ["foto-deformada"]); // ancho y alto fijos
  assert.deepEqual(riesgos({ ...foto, altoFijo: true, objectFit: "cover" }), []);
  assert.deepEqual(riesgos({ ...foto, aspectRatio: "4 / 3" }).map((r) => r.tipo), ["foto-deformada"]); // forma fija distinta
  // la forma la escribe el generador a partir de la propia foto (Víctor): no hay riesgo
  assert.deepEqual(riesgos({ ...foto, aspectRatio: "1800 / 1200" }), []);
});
