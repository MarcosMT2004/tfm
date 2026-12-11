// Pruebas del Guardián al revés (npm test): cuando Marcos cambia el código de la web, ¿siguen valiendo los
// límites del panel? Aquí se prueba la parte que decide, con una web imaginaria descrita por «rompe(n)».
import { test } from "node:test";
import assert from "node:assert/strict";
import { limitesDeReglas, revisarLimite } from "./codigo.js";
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
