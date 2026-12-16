// Pruebas de la mejora 2 de la ronda 6 (2026-12-16): contenido caducado.
import { test } from "node:test";
import assert from "node:assert/strict";
import { contenidoCaducado, textoVisible } from "./caducado.js";

const HOY = new Date("2027-02-10T08:00:00Z");

test("textoVisible: sin etiquetas, scripts ni estilos, con los espacios y las entidades bien", () => {
  assert.equal(textoVisible("<style>p{}</style><p>Abierto&nbsp;hasta el <b>31</b> de enero</p><script>var a='3 de enero'</script>"), "Abierto hasta el 31 de enero");
});

test("contenidoCaducado: un anuncio con fecha que ya ha pasado (con año y sin año)", () => {
  const r = contenidoCaducado("Horario especial: abierto hasta el 31 de enero de 2027. Te esperamos.", HOY);
  assert.equal(r.length, 1);
  assert.match(r[0].que, /«.*hasta el 31 de enero de 2027.*»/);
  assert.equal(r[0].fecha, "2027-01-31");
  assert.equal(contenidoCaducado("Oferta válida hasta el 15/01/2027", HOY)[0].fecha, "2027-01-15");
  // sin año: la última vez que fue esa fecha (hace menos de dos meses)
  assert.equal(contenidoCaducado("Próximo concierto: sábado 23 de enero en la plaza", HOY)[0].fecha, "2027-01-23");
});

test("contenidoCaducado: no avisa de fechas que son historia (exposiciones, noticias) ni de las futuras", () => {
  assert.deepEqual(contenidoCaducado("Exposición individual en la galería Blanca, 3 de mayo de 2019.", HOY), [], "sin palabra de anuncio y muy vieja");
  assert.deepEqual(contenidoCaducado("Publicado el 2 de febrero de 2027", HOY), [], "sin palabra de anuncio");
  assert.deepEqual(contenidoCaducado("Inscripciones abiertas hasta el 28 de febrero de 2027", HOY), [], "todavía no ha pasado");
  assert.deepEqual(contenidoCaducado("Oferta hasta el 31 de diciembre de 2024", HOY), [], "hace más de un año: es un archivo, no un anuncio olvidado");
  assert.deepEqual(contenidoCaducado("Abierto hasta el 15 de octubre", HOY), [], "sin año y hace más de dos meses: puede ser cada año");
  assert.deepEqual(contenidoCaducado("Abierto de 9:00 a 14:00 hasta las 20:00", HOY), [], "horas, no fechas");
});

test("contenidoCaducado: Navidad o Black Friday fuera de temporada", () => {
  assert.match(contenidoCaducado("Consulta nuestro horario de Navidad", HOY)[0].que, /Navidad/);
  assert.deepEqual(contenidoCaducado("Consulta nuestro horario de Navidad", new Date("2026-12-20")), [], "en diciembre es lo normal");
  assert.match(contenidoCaducado("¡Descuentos de Black Friday!", HOY)[0].que, /Black Friday/);
});

test("contenidoCaducado: la misma frase repetida en varias páginas sale una vez", () => {
  assert.equal(contenidoCaducado("Abierto hasta el 31 de enero de 2027. Menú. Abierto hasta el 31 de enero de 2027.", HOY).length, 1);
});
