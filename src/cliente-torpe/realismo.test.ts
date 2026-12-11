// Pruebas de qué cambios puede guardar de verdad el cliente con Pages CMS 3.2.1 (npm test). Sale de leer su
// código: al guardar quita «», null, listas y bloques vacíos (sanitizeStructuredContent), no deja guardar
// un elemento vacío en una lista y un campo de texto guarda siempre texto.
import { test } from "node:test";
import assert from "node:assert/strict";
import { BORRAR, panelLoDeja } from "./mutaciones.js";
import { controlLoGuarda } from "./azar.js";
import type { Campo, CampoPanel } from "./panel.js";

const campo = (def: CampoPanel, formato: Campo["formato"] = "json"): Campo => ({ archivo: "datos/x.json", formato, ruta: [def.name], def, medio: { input: "img", output: "/img" }, defRuta: { entrada: 0, nombres: [def.name] } });
const texto = campo({ name: "titulo", type: "string" });

test("realismo: un campo de texto nunca guarda un número ni «null», ni siquiera en JSON", () => {
  assert.equal(panelLoDeja(texto, 2026), false);
  assert.equal(panelLoDeja(texto, null), false);
  assert.equal(controlLoGuarda(texto, 2026), false);
  assert.equal(controlLoGuarda(texto, null), false);
  assert.equal(panelLoDeja(texto, "2026"), true);
});

test("realismo: Pages CMS nunca escribe «» ni una lista vacía: vaciar es quitar el campo", () => {
  const lista = campo({ name: "obras", type: "object", list: true, fields: [{ name: "nombre", type: "string" }] });
  assert.equal(panelLoDeja(texto, ""), false);
  assert.equal(panelLoDeja(lista, []), false);
  assert.equal(panelLoDeja(lista, BORRAR), true);
});

test("realismo: un elemento vacío en una lista no se deja guardar, tenga o no obligatorios dentro", () => {
  const lista = campo({ name: "obras", type: "object", list: true, fields: [{ name: "nombre", type: "string" }] });
  assert.equal(panelLoDeja(lista, [{ nombre: "A" }, {}]), false);
  const textos = campo({ name: "etiquetas", type: "string", list: true });
  assert.equal(panelLoDeja(textos, ["a", ""]), false);
});

test("realismo: un bloque opcional se puede vaciar aunque tenga obligatorios dentro; uno obligatorio no", () => {
  const horario = campo({ name: "horario", type: "object", fields: [{ name: "lunes", type: "string", required: true }] });
  assert.equal(panelLoDeja(horario, BORRAR), true);
  assert.equal(panelLoDeja(campo({ ...horario.def, required: true }), BORRAR), false);
});

import { generarMutaciones, PEGADO_DE_WORD, SOLO_INVISIBLE } from "./mutaciones.js";

test("invisibles (ronda 3, idea 3): el Cliente Torpe pega desde Word y pega invisibles, y el panel lo deja", () => {
  const obligatorio = campo({ name: "titulo", type: "string", required: true, options: { minlength: 3 } } as CampoPanel);
  const ms = generarMutaciones([obligatorio]);
  const word = ms.find((m) => m.cambio === "pegado-de-word");
  const invisible = ms.find((m) => m.cambio === "solo-invisible");
  assert.ok(word?.realista && invisible?.realista);
  assert.ok(PEGADO_DE_WORD.includes("\u00A0"));
  // tres espacios de ancho cero: JavaScript no los quita con trim(), así que pasan «obligatorio» y «3 letras»
  assert.equal(panelLoDeja(obligatorio, SOLO_INVISIBLE), true);
});
