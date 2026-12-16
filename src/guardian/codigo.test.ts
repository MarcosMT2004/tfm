// Pruebas del Guardián al revés (npm test): cuando Marcos cambia el código de la web, ¿siguen valiendo los
// límites del panel? Aquí se prueba la parte que decide, con una web imaginaria descrita por «rompe(n)».
import { test } from "node:test";
import assert from "node:assert/strict";
import { limitesDeReglas, loTraeTuCambio, revisarLimite } from "./codigo.js";
import type { Regla } from "../cliente-torpe/reglas.js";

const regla = (clave: Regla["clave"], valor: any, campo = "inicio.titulo"): Regla => ({ campo, defRuta: { entrada: 0, nombres: ["titulo"] }, clave, valor, porque: "", origen: "prueba" });

test("limitesDeReglas: saca los límites que se pueden volver a medir, con su número", () => {
  const l = limitesDeReglas([
    regla("pattern", "^(?![\\s\\S]*\\S{36})[\\s\\S]*$"), // palabras de 35 letras como mucho
    regla("pattern", "^[^<>]*$"), // sin código
    regla("maxlength", 63),
    regla("list.max", 12),
    regla("required", true), // no es un límite que dependa del diseño
  ]);
  assert.deepEqual(l.map((x) => [x.tipo, x.valor]), [["palabra", 35], ["codigo", undefined], ["letras", 63], ["elementos", 12]]);
});

const web = (limite: number) => async (n: number) => n > limite; // rompe a partir de limite + 1

test("revisarLimite: el código nuevo aguanta menos → el límite baja, con el número exacto", async () => {
  const [l] = limitesDeReglas([regla("maxlength", 63)]);
  assert.deepEqual(await revisarLimite(l, web(48)), { estado: "baja", antes: 63, ahora: 48 });
});

test("revisarLimite: el código nuevo aguanta lo mismo → sigue igual", async () => {
  const [l] = limitesDeReglas([regla("maxlength", 63)]);
  assert.deepEqual(await revisarLimite(l, web(63)), { estado: "igual", antes: 63, ahora: 63 });
});

test("revisarLimite: el código nuevo aguanta más → el límite puede subir", async () => {
  const [l] = limitesDeReglas([regla("pattern", "^(?![\\s\\S]*\\S{21})[\\s\\S]*$")]);
  assert.deepEqual(await revisarLimite(l, web(40)), { estado: "sube", antes: 20, ahora: 40 });
});

test("revisarLimite: ya no rompe ni con lo más largo que se prueba → la regla sobra", async () => {
  const [l] = limitesDeReglas([regla("pattern", "^(?![\\s\\S]*\\S{21})[\\s\\S]*$")]);
  assert.deepEqual(await revisarLimite(l, async () => false), { estado: "sobra", antes: 20, ahora: undefined });
});

test("revisarLimite: una regla de «sin código» sigue haciendo falta si el código pegado aún se ejecuta", async () => {
  const [l] = limitesDeReglas([regla("pattern", "^[^<>]*$")]);
  assert.deepEqual(await revisarLimite(l, async () => true), { estado: "igual", antes: undefined, ahora: undefined });
  assert.deepEqual(await revisarLimite(l, async () => false), { estado: "sobra", antes: undefined, ahora: undefined });
});

// 2026-12-16, prueba en GitHub real: con un cambio de CSS sin relación salían 13 límites «ya no hace falta»
// que ya sobraban antes del cambio. Solo se cuenta lo que trae el cambio: con el código viejo era distinto.
test("loTraeTuCambio: un límite que ya sobraba con el código viejo no es cosa de tu cambio", async () => {
  const [l] = limitesDeReglas([regla("maxlength", 63)]);
  const sobra = { estado: "sobra" as const, antes: 63, ahora: undefined };
  assert.equal(await loTraeTuCambio(l, sobra, async () => false), false); // el viejo tampoco rompía
  assert.equal(await loTraeTuCambio(l, sobra, web(63)), true); // el viejo sí rompía: lo ha aflojado tu cambio
});

test("loTraeTuCambio: un límite que ya podía subir con el código viejo no es cosa de tu cambio", async () => {
  const [l] = limitesDeReglas([regla("maxlength", 63)]);
  const sube = { estado: "sube" as const, antes: 63, ahora: 90 };
  assert.equal(await loTraeTuCambio(l, sube, web(80)), false);
  assert.equal(await loTraeTuCambio(l, sube, web(63)), true);
});

test("loTraeTuCambio: «sin código» que ya no se ejecutaba antes no es cosa de tu cambio; lo que baja, siempre", async () => {
  const [codigo] = limitesDeReglas([regla("pattern", "^[^<>]*$")]);
  const sobra = { estado: "sobra" as const, antes: undefined, ahora: undefined };
  assert.equal(await loTraeTuCambio(codigo, sobra, async () => false), false);
  assert.equal(await loTraeTuCambio(codigo, sobra, async () => true), true);
  const [l] = limitesDeReglas([regla("maxlength", 63)]);
  let preguntas = 0;
  assert.equal(await loTraeTuCambio(l, { estado: "igual", antes: 63, ahora: 63 }, async () => (preguntas++, false)), false);
  assert.equal(preguntas, 0); // no hace falta generar la web vieja
});

// 2026-12-16, PR de guardian-prueba: un límite que ya se quedaba corto con el código publicado frenaba un
// cambio que no tocaba la web. No es culpa del cambio: se dice aparte, sin frenar.
test("loTraeTuCambio: un límite que ya se quedaba corto con el código viejo no es cosa de tu cambio", async () => {
  const [l] = limitesDeReglas([regla("maxlength", 63)]);
  const baja = { estado: "baja" as const, antes: 63, ahora: 48 };
  assert.equal(await loTraeTuCambio(l, baja, web(48)), false); // con el código viejo, 63 ya rompía
  assert.equal(await loTraeTuCambio(l, baja, web(63)), true); // con el viejo aguantaba: lo rompe tu cambio
});
