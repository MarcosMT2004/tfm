// Pruebas de la idea 3 de la tercera ronda (npm test): caracteres invisibles pegados de Word o WhatsApp.
import { test } from "node:test";
import assert from "node:assert/strict";
import { invisibles, limpiarInvisibles, avisosDeInvisibles } from "./invisibles.js";

test("invisibles: encuentra los que no se ven y cuenta cuántos hay", () => {
  assert.deepEqual(invisibles("Hola​mundo​"), [{ nombre: "espacio de ancho cero", cuantos: 2 }]);
  assert.deepEqual(invisibles("a­b﻿"), [{ nombre: "guion invisible", cuantos: 1 }, { nombre: "marca invisible de Word (BOM)", cuantos: 1 }]);
  assert.deepEqual(invisibles("texto normal, con tildes y ñ"), []);
});

test("invisibles: un espacio duro suelto es normal («10 €»); varios seguidos uniendo palabras no", () => {
  assert.deepEqual(invisibles("Precio: 10 €"), []);
  assert.deepEqual(invisibles("Gran fiesta del pueblo este sábado"), [{ nombre: "espacio que no deja partir la línea", cuantos: 5 }]);
});

test("limpiarInvisibles: quita los invisibles y cambia los espacios duros por normales", () => {
  assert.equal(limpiarInvisibles("Gran fiesta​ del­pueblo"), "Gran fiesta delpueblo");
});

test("avisos: campo que parece relleno pero solo tiene invisibles → aviso de que saldrá vacío", () => {
  const a = avisosDeInvisibles([{ etiqueta: "Portada › Título", despues: "​ " }]);
  assert.equal(a.length, 1);
  assert.equal(a[0].grave, false);
  assert.match(a[0].que, /vacío/);
});

test("avisos: texto con invisibles → aviso con qué hay y qué hacer; sin invisibles, nada", () => {
  const a = avisosDeInvisibles([
    { etiqueta: "Noticias › Texto", despues: "Hola​ mundo" },
    { etiqueta: "Noticias › Título", despues: "Sin nada raro" },
  ]);
  assert.equal(a.length, 1);
  assert.equal(a[0].donde, "Noticias › Texto");
  assert.match(a[0].que, /espacio de ancho cero/);
  assert.match(a[0].hacer, /escribe|pega/i);
});

test("el aviso dice bien los plurales («10 espacios que no dejan partir la línea»)", () => {
  const a = avisosDeInvisibles([{ etiqueta: "Título", antes: "Hola", despues: "Exposición colectiva de pintura" } as any]);
  assert.match(a[0].que, /3 espacios que no dejan partir la línea/);
});

test("invisibles: la unión de los emojis compuestos (👨‍👩‍👧, ❤️‍🔥) no cuenta: es parte del emoji", () => {
  assert.deepEqual(invisibles("Familia 👨‍👩‍👧 feliz ❤️‍🔥"), []);
  // pero entre letras sí es un invisible pegado
  assert.deepEqual(invisibles("pala‍bra"), [{ nombre: "espacio de ancho cero", cuantos: 1 }]);
});

test("limpiarInvisibles: deja los emojis compuestos enteros", () => {
  assert.equal(limpiarInvisibles("Hola\u200B 👨‍👩‍👧"), "Hola 👨‍👩‍👧");
});

test("avisosDeInvisibles: en una lista de textos mira los que ha escrito ahora, no los que ya estaban", () => {
  const viejo = "ho\u200Bla";
  assert.deepEqual(avisosDeInvisibles([{ etiqueta: "Horario", antes: [viejo], despues: [viejo, "lunes"] }]), []);
  assert.equal(avisosDeInvisibles([{ etiqueta: "Horario", antes: [viejo], despues: [viejo, "mar\u200Btes", "jue\u200Bves"] }]).length, 1);
});
