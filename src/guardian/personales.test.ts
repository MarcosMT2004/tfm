// Pruebas de la idea 6 (npm test): datos personales que el cliente publica sin querer.
import { test } from "node:test";
import assert from "node:assert/strict";
import { avisosDePersonales, datosPersonales } from "./personales.js";

test("datosPersonales: DNI y NIE con su letra buena, IBAN, teléfonos y correos", () => {
  assert.deepEqual(datosPersonales("Ganadora: Ana, DNI 12345678Z, tel. 612 345 678").map((d) => [d.tipo, d.valor]), [["DNI o NIE", "12345678Z"], ["teléfono", "612 345 678"]]);
  assert.deepEqual(datosPersonales("NIE X1234567L y cuenta ES91 2100 0418 4502 0005 1332").map((d) => d.tipo), ["DNI o NIE", "cuenta bancaria (IBAN)"]);
  assert.deepEqual(datosPersonales("pedro.garcia@gmail.com o +33 5 53 05 25 28").map((d) => d.tipo), ["correo", "teléfono"]);
  // un número con forma de DNI pero letra que no cuadra no es un DNI (referencia, código de producto…)
  assert.deepEqual(datosPersonales("Referencia 12345678A"), []);
  assert.deepEqual(datosPersonales("Año 2026, 45 obras, 20 × 20 cm"), []);
});

test("avisosDePersonales: avisa sin frenar solo de lo nuevo (el teléfono de contacto que ya estaba no cuenta)", () => {
  const cambios = [
    { etiqueta: "Noticias › Texto", despues: "Felicidades a Ana (DNI 12345678Z). Llamad al 612 345 678." },
    { etiqueta: "Contacto › Teléfono", despues: "600 111 222" },
  ];
  const avisos = avisosDePersonales(cambios, "Llámanos al 600 111 222 o al 612 345 678");
  assert.equal(avisos.length, 1);
  assert.equal(avisos[0].grave, false);
  assert.equal(avisos[0].donde, "Noticias › Texto");
  assert.match(avisos[0].que, /DNI o NIE/);
});

test("avisosDePersonales: en un campo hecho para eso (correo, teléfono, NIF de contacto) no se avisa", () => {
  const cambios = [
    { etiqueta: "Portada › Correo de contacto", despues: "nuevo@gmail.com" },
    { etiqueta: "Organizaciones › Contacto › Teléfono", despues: "612 345 678" },
    { etiqueta: "Aviso legal › NIF", despues: "12345678Z" },
  ];
  assert.deepEqual(avisosDePersonales(cambios, ""), []);
});

test("datosPersonales: las cifras dentro de un enlace (un perfil de LinkedIn) no son un teléfono", () => {
  assert.deepEqual(datosPersonales("https://www.linkedin.com/in/ana-perez-612345678"), []);
});

test("avisosDePersonales: también mira dentro de una lista de textos (los párrafos llegan juntos)", () => {
  const avisos = avisosDePersonales([{ etiqueta: "Noticia › Párrafos", despues: ["Hola a todos", "El DNI de Ana es 12345678Z"] }], "");
  assert.equal(avisos.length, 1);
  assert.match(avisos[0].que, /DNI o NIE «12345678Z»/);
});
