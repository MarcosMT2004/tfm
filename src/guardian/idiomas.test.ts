// Pruebas de la idea 7 de la tercera ronda (npm test): idiomas desincronizados.
import { test } from "node:test";
import assert from "node:assert/strict";
import { versionesEnOtrosIdiomas, datosClave, avisosDeIdiomas } from "./idiomas.js";

test("versiones: carpeta por idioma, sufijo en el nombre y nada si no hay traducciones", () => {
  const todos = ["content/es/horario.md", "content/en/horario.md", "content/ca/horario.md", "blog/hola.es.md", "blog/hola.en.md", "otra/sola.md"];
  assert.deepEqual(versionesEnOtrosIdiomas("content/es/horario.md", todos), ["content/ca/horario.md", "content/en/horario.md"]);
  assert.deepEqual(versionesEnOtrosIdiomas("blog/hola.es.md", todos), ["blog/hola.en.md"]);
  assert.deepEqual(versionesEnOtrosIdiomas("otra/sola.md", todos), []);
});

test("datosClave: precios, horas, fechas, teléfonos y números sueltos; no las palabras", () => {
  assert.deepEqual(datosClave("Abrimos de 9:30 a 14:00, menú 12,50 € y tel. 612 345 678"), ["9:30", "14:00", "12,50", "612345678"]);
  assert.deepEqual(datosClave("Open from 9:30 to 14:00"), ["9:30", "14:00"]);
});

test("avisos: cambia el horario en español y en inglés sigue el viejo → aviso con el dato", () => {
  const a = avisosDeIdiomas(
    [{ etiqueta: "Horario (es) › Texto", archivo: "content/es/horario.md", ruta: ["body"], antes: "Abrimos de 9:30 a 14:00", despues: "Abrimos de 10:00 a 14:00" }],
    ["content/es/horario.md", "content/en/horario.md"],
    (f) => (f === "content/en/horario.md" ? { body: "Open from 9:30 to 14:00" } : {}),
  );
  assert.equal(a.length, 1);
  assert.equal(a[0].grave, false);
  assert.match(a[0].que, /9:30/);
  assert.match(a[0].que, /content\/en\/horario\.md/);
});

test("avisos: si la otra versión ya está al día, o el cambio no toca datos, no se avisa", () => {
  const leer = () => ({ body: "Open from 10:00 to 14:00" });
  assert.deepEqual(avisosDeIdiomas([{ etiqueta: "x", archivo: "content/es/horario.md", ruta: ["body"], antes: "De 9:30 a 14:00", despues: "De 10:00 a 14:00" }], ["content/es/horario.md", "content/en/horario.md"], leer), []);
  assert.deepEqual(avisosDeIdiomas([{ etiqueta: "x", archivo: "content/es/horario.md", ruta: ["body"], antes: "Hola", despues: "Hola a todos" }], ["content/es/horario.md", "content/en/horario.md"], () => ({ body: "Hi" })), []);
});

test("avisosDeIdiomas: el dato viejo «10» no se confunde con «100» o «2010» en la otra versión", () => {
  const cambios = [{ etiqueta: "Horario", archivo: "content/es/inicio.json", ruta: ["horario"], antes: "Abrimos a las 10", despues: "Abrimos a las 11" }];
  const otra = { horario: "We open at 11, since 2010, 100 seats" };
  assert.deepEqual(avisosDeIdiomas(cambios, ["content/es/inicio.json", "content/en/inicio.json"], () => otra), []);
});

test("avisosDeIdiomas: un precio con decimales («12.50») que sigue en la otra versión sí se avisa", () => {
  const cambios = [{ etiqueta: "Precio", archivo: "content/es/inicio.json", ruta: ["precio"], antes: "Menú: 12.50 €", despues: "Menú: 13.50 €" }];
  const otra = { precio: "Menu: 12.50 €" };
  assert.equal(avisosDeIdiomas(cambios, ["content/es/inicio.json", "content/en/inicio.json"], () => otra).length, 1);
});
