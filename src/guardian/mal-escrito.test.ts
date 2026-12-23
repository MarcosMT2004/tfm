import { test } from "node:test";
import assert from "node:assert/strict";
import { avisosDeMalEscrito } from "./mal-escrito.js";

const de = (antes: any, despues: any, etiqueta = "Portada › Dato") => avisosDeMalEscrito([{ etiqueta, antes, despues }]).map((a) => a.que);

test("un correo que deja de ser un correo", () => {
  assert.match(de("hola@bar.es", "hola bar.es")[0], /no es un correo/);
  assert.match(de("hola@bar.es", "hola@bar")[0], /no es un correo/);
  assert.match(de(undefined, "hola bar.es", "Contacto › Correo")[0], /no es un correo/, "aunque antes estuviera vacío, por el nombre del campo");
  assert.deepEqual(de("hola@bar.es", "reservas@bar.es"), []);
  assert.deepEqual(de("Escribe a hola@bar.es", "Ven a vernos"), [], "un texto que hablaba de un correo no es un campo de correo");
});

test("un enlace que ya no lleva a ningún sitio", () => {
  assert.match(de("https://www.instagram.com/bar/", "htps:/www.instagram.com/bar")[0], /no es una dirección/);
  assert.match(de("https://bar.es", "https://bar es")[0], /no es una dirección/);
  assert.deepEqual(de("https://bar.es", "https://bar.es/carta"), []);
  assert.deepEqual(de("https://bar.es/carta", "/carta"), [], "una página de la propia web vale");
  assert.deepEqual(de("https://bar.es", "www.bar.es"), [], "sin https:// lo dejan escribir muchos paneles");
});

test("un teléfono al que le faltan o le sobran cifras", () => {
  assert.match(de("600 123 456", "60012345")[0], /8 cifras/);
  assert.match(de("+34 600 123 456", "+34 600 123 4567")[0], /10 cifras/);
  assert.deepEqual(de("600123456", "926 12 34 56"), []);
  assert.deepEqual(de("600123456", "+33 6 12 34 56 78"), [], "uno de fuera puede tener otras");
});

test("un precio diez veces mayor o menor: casi siempre falta la coma", () => {
  assert.match(de("6,50", "650")[0], /de 6,50 a 650/);
  assert.match(de("15 €", "1500 €")[0], /de 15 € a 1500 €/);
  assert.match(de(12, 1.2)[0], /de 12 a 1.2/);
  assert.deepEqual(de("6,50", "7,00"), []);
  assert.deepEqual(de("9", "15"), []);
  assert.deepEqual(de("1.200 €", "1.350 €"), [], "el punto de los miles");
  assert.deepEqual(de("5 €", "Gratis"), []);
  assert.deepEqual(de("0", "20"), []);
  assert.deepEqual(de("1", "12", "Obras › Orden"), [], "un número pequeño sin moneda puede ser un orden o una cantidad");
});

test("un teléfono de otro país al que le falta una cifra del que había (webs nuevas, 22-12)", () => {
  const ver = (antes: string, despues: string) => avisosDeMalEscrito([{ etiqueta: "Contacto › Teléfono", antes, despues }]);
  assert.match(ver("(312) 555-0142", "(312) 555-014")[0].que, /falta una cifra/);
  assert.match(ver("+52 55 5555 0142", "+52 55 5555 01422")[0].que, /sobra una cifra/);
  assert.deepEqual(ver("(312) 555-0142", "(312) 555-0199"), []);
  assert.deepEqual(ver("+52 55 5555 0142", "+52 33 1234 567 89"), []); // otro número entero: no se sabe
});

test("un correo o un enlace que no lo son no se publican; un teléfono raro, solo se avisa (23-12)", () => {
  const ver = (antes: string, despues: string) => avisosDeMalEscrito([{ etiqueta: "Contacto › Dato", antes, despues }])[0].grave;
  assert.equal(ver("hola@bar.es", "hola@bar,es"), true);
  assert.equal(ver("https://bar.es/carta", "https://https://bar.es/carta"), true);
  assert.equal(ver("612 345 678", "612 345 67"), false);
});

test("varios correos y enlaces menos corrientes también valen (revisión del 23-12)", () => {
  const ver = (antes: string, despues: string) => avisosDeMalEscrito([{ etiqueta: "Contacto › Dato", antes, despues }]);
  assert.deepEqual(ver("hola@bar.es", "hola@bar.es, reservas@bar.es"), []);
  for (const e of ["tel:+34 600 100 200", "mailto:a@b.es?subject=Quiero una mesa", "https://bar.es/carta de vinos.pdf", "whatsapp://send?phone=600100200", "./carta.pdf", "?reservar"]) assert.deepEqual(ver("https://bar.es", e), [], e);
  assert.equal(ver("https://bar.es", "pregunta en la barra")[0].grave, true);
  assert.equal(ver("https://bar.es", "https://bar")[0].grave, true);
});

test("un teléfono con el prefijo entre paréntesis tiene nueve cifras", () => {
  assert.deepEqual(avisosDeMalEscrito([{ etiqueta: "Teléfono", antes: "600 100 200", despues: "(+34) 600100200" }]), []);
  assert.equal(avisosDeMalEscrito([{ etiqueta: "Teléfono", antes: "600 100 200", despues: "(+34) 60010020" }]).length, 1);
});

test("un enlace copiado recortado, con puntos suspensivos", () => {
  assert.match(de("https://www.facebook.com/tasca", "https://www.facebook.com/asociaci…")[0], /recortad/);
  assert.match(de("https://www.facebook.com/tasca", "https://www.facebook.com/asociaci...")[0], /recortad/);
});

test("dar la vuelta a una lista de contactos no es escribir mal un correo", () => {
  const r = avisosDeMalEscrito([
    { etiqueta: "Contacto (nº 1) › Enlace", antes: "hola@bar.es", despues: "https://github.com/bar" },
    { etiqueta: "Contacto (nº 3) › Enlace", antes: "https://github.com/bar", despues: "hola@bar.es" },
  ]);
  assert.deepEqual(r, []);
});
