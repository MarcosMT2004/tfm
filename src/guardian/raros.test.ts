// Errores que nadie ha apuntado en una lista: se ven comparando con el resto de la web (23-12). npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { avisosDeCosasRaras, casiIgual } from "./raros.js";

const WEB = '{"texto": "Nuestro template de Kubernetes. Otro template más, y el template de siempre. La experience de la casa"}';
const de = (despues: any, web = WEB, antes: any = "") => avisosDeCosasRaras([{ etiqueta: "Inicio › Texto", antes, despues, def: { type: "text" } }], web).map((a) => a.que);

test("una palabra casi igual que otra que la web usa mucho", () => {
  assert.match(de("Un tempalte nuevo")[0], /«tempalte».*«template» sale 3 veces/);
  assert.deepEqual(de("Un template nuevo"), []);
  assert.deepEqual(de("La experince"), [], "la otra solo sale una vez: puede ser casualidad");
  assert.deepEqual(de("Un tempalte nuevo", WEB, "Un tempalte viejo"), [], "ya estaba");
  assert.deepEqual(de("Unos templates nuevos"), [], "un plural no es una falta");
});

test("casiIgual: letras de más, de menos o bailadas, pero no otra palabra", () => {
  assert.ok(casiIgual("langauge", "language"));
  assert.ok(casiIgual("personnal", "personal"));
  assert.ok(!casiIgual("contacts", "contracts"));
  assert.ok(!casiIgual("charming", "charging"));
  assert.ok(!casiIgual("cerveza", "cervezas"));
  assert.ok(!casiIgual("cantamos", "encantamos"));
});

test("enlaces a medio escribir (todos vistos en webs de verdad)", () => {
  for (const mal of ["(la carta)[https://bar.es/carta]", "[la carta]((https://bar.es/carta))", "[la carta](://bar.es/carta)", "[la carta](https://bar.es/carta y los vinos", "[la carta]()", "[la carta] (https://bar.es/carta)"]) assert.match(de(`Mira ${mal}`)[0] ?? "", /enlace mal escrito/, mal);
  for (const bien of ["[la carta](https://bar.es/carta)", '[la carta](https://bar.es/carta "Carta")', "[la carta](/carta/) (en PDF)", "Ver la carta (en https://bar.es)", "[1] (nota al pie)"]) assert.deepEqual(de(`Mira ${bien}`), [], bien);
});

test("una palabrita dos veces", () => {
  assert.match(de("Venid a a probar el vino de de la casa")[0], /repetida/);
  assert.deepEqual(de("Es muy, muy bueno. Lo que que no sé. Y la, la, la. Una y una."), ["hay una palabra repetida: «que que»"]);
  assert.deepEqual(de("La la la la, cantaba"), [], "eso es una canción");
});

test("signos que parecen restos de un programa", () => {
  assert.match(de("Hola {{nombre}}, tu mesa está lista")[0], /\{\{nombre\}\}/);
  assert.match(de("Lunes: cerrado\\nMartes: abierto")[0], /\\n/);
  assert.match(de("Total: #REF!")[0], /#REF!/);
  assert.match(de("Ma=C3=B1ana abrimos")[0], /programa/);
  assert.deepEqual(de("Un 50 % en pan & vino (5 < 6) #oferta"), []);
  assert.deepEqual(de("https://bar.es/mi%20carta"), [], "en una dirección es normal");
  assert.deepEqual(de("Escribe {{ page.title }}", '{"t":"Usa {{ site.url }}"}'), [], "la web ya habla de eso");
  assert.deepEqual(de("Pon `{{nombre}}` ahí"), [], "un ejemplo de código");
});
