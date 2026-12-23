// Faltas de ortografía en lo que el cliente acaba de escribir (ronda 7, idea 2, 22-12-2026).
import { test } from "node:test";
import assert from "node:assert/strict";
import { avisosDeOrtografia, conoce, corregir } from "./ortografia.js";

const cambio = (despues: unknown, antes: unknown = "", type = "string") => ({ etiqueta: "Inicio › Texto", antes, despues, def: { name: "t", type } });
const WEB = "Diseñamos casas y jardines en la sierra. Trabajamos con madera, piedra y mucha luz. Pregunta por Ylenia.";

test("conoce: palabras del diccionario y sus formas (plurales, verbos, diminutivos, prefijos)", () => {
  for (const p of ["casa", "casas", "publicamos", "publicación", "publicaciones", "Teléfono", "rapidísimo", "decírselo", "jardines", "deshacer", "veintidós"]) assert.ok(conoce(p), p);
  for (const p of ["telefono", "tambien", "arquitecura", "haver", "publicamsos"]) assert.ok(!conoce(p), p);
});

test("corregir: primero la tilde, luego las confusiones de siempre y las letras bailadas", () => {
  assert.equal(corregir("telefono"), "teléfono");
  assert.equal(corregir("tambien"), "también");
  assert.equal(corregir("haver"), "haber");
  assert.equal(corregir("arquitecura"), "arquitectura");
  assert.equal(corregir("Exposicion"), "Exposición", "respeta la mayúscula");
  assert.equal(corregir("risotipografia"), undefined, "si no se parece a nada, no se inventa");
});

test("avisa de la falta con su corrección, sin frenar", () => {
  const [a, ...mas] = avisosDeOrtografia([cambio("Llama al telefono de la tienda")], WEB);
  assert.equal(mas.length, 0);
  assert.equal(a.grave, false);
  assert.equal(a.donde, "Inicio › Texto");
  assert.match(a.que, /«telefono».*«teléfono»/);
});

test("solo mira las palabras nuevas: ni lo que ya estaba en el campo ni lo que ya sale en la web", () => {
  assert.deepEqual(avisosDeOrtografia([cambio("El telefono es nuevo", "El telefono")], WEB), []);
  assert.deepEqual(avisosDeOrtografia([cambio("Pregunta por ylenia")], WEB), []);
});

test("no molesta con nombres propios, siglas, enlaces, correos, códigos ni campos que no son texto", () => {
  assert.deepEqual(avisosDeOrtografia([cambio("Exposición en Casa Vivancoz con Pere, en BCNN. Más en https://telefono.es/tambien o en tambien@telefono.es #telefono foto_telefono.jpg")], WEB), []);
  assert.deepEqual(avisosDeOrtografia([cambio("telefono", "", "select"), cambio("/img/telefono.jpg", "", "image")], WEB), []);
});

test("medido con las webs reales: ni un lugar al empezar un título, ni un campo técnico", () => {
  assert.deepEqual(avisosDeOrtografia([cambio("Ruidera")], WEB), []);
  assert.equal(avisosDeOrtografia([cambio("Exposicion de verano")], WEB).length, 1, "pero una falta clara al empezar, sí");
  assert.deepEqual(avisosDeOrtografia([{ ...cambio("analogica"), def: { name: "ancla", type: "string" } }], WEB), []);
});

test("si la web no está en español, no dice nada", () => {
  assert.deepEqual(avisosDeOrtografia([cambio("We design houses for telefono people")], "We design houses and gardens with natural light, wood and stone for every family in the city."), []);
});

test("las claves y rutas de los datos no cuentan como palabras de la web («edicion» es un nombre interno, no un texto)", () => {
  const datos = '{ "edicion": "1", "foto": "img/exposicion.jpg", "texto": "Diseñamos casas y jardines en la sierra.\\nTrabajamos con madera" }\ncancion: "Una canción de verano"';
  assert.equal(avisosDeOrtografia([cambio("Edicion, exposicion y cancion")], datos).length, 1);
  assert.match(avisosDeOrtografia([cambio("Edicion, exposicion y cancion")], datos)[0].que, /Edición.*exposición.*canción/);
});

test("«numero», «pagina» o «ultimo» sin tilde son verbos que nadie usa: se avisa", () => {
  assert.match(avisosDeOrtografia([cambio("El ultimo numero, en esta pagina")], WEB)[0].que, /último.*número.*página/);
});

test("una entrada nueva entera y las listas de textos también se miran", () => {
  assert.equal(avisosDeOrtografia([cambio(["Diseño de jardines", "Reforma de baños tambien"], undefined)], WEB).length, 1);
});

test("«Bora Bora» al empezar: si la misma palabra sale con mayúscula en medio de la frase, es un nombre (webs nuevas del 22-12)", () => {
  assert.deepEqual(avisosDeOrtografia([cambio("Bora Bora, paso a paso")], WEB), []);
});

test("las palabras de una carta que no están en el diccionario no son faltas (mes simulado del 23-12)", () => {
  assert.deepEqual("ajillo boletus carrilleras lechazo salpicón burrata rúcula quinoa risotto canelones albariño".split(" ").filter((p) => !conoce(p)), []);
  assert.ok(!conoce("pimiemto"));
});
