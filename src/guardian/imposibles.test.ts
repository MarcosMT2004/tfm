// Cosas que no pueden ser: un 31 de noviembre, las 13:75, un paréntesis sin cerrar… (24-12). npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { avisosDeImposibles } from "./imposibles.js";

const HOY = new Date("2026-12-24");
const de = (despues: any, { antes = "" as any, web = "", type = "text", name = "texto" } = {}) => avisosDeImposibles([{ etiqueta: "Inicio › Texto", antes, despues, def: { name, type } }], web, HOY).map((a) => a.que);
const ve = (re: RegExp, ...textos: string[]) => textos.forEach((t) => assert.match(de(t)[0] ?? "", re, t));
const calla = (...textos: string[]) => textos.forEach((t) => assert.deepEqual(de(t), [], t));

test("un día de la semana que no es el de esa fecha", () => {
  assert.match(de("Nos vemos el lunes 25 de diciembre de 2026.")[0], /«lunes 25 de diciembre de 2026».*viernes/);
  ve(/Friday/, "Join us on Monday, December 25, 2026.", "Join us on Monday 25 December 2026", "Monday, the 25th of December 2026");
  calla("El viernes 25 de diciembre de 2026", "Friday, December 25, 2026", "Friday 25th December 2026");
  ve(/ningún año cercano/, "Venid el lunes 25 de diciembre"); // 2025 jueves, 2026 viernes, 2027 sábado
  calla("Venid el viernes 25 de diciembre", "Venid el sábado 25 de diciembre", "Los lunes, 25 de descuento", "El lunes. 25 de diciembre: cerrado");
});

test("un día o una hora que no existen", () => {
  ve(/no existe/, "El plazo acaba el 31 de noviembre.", "The deadline is November 31.", "Hasta el 30 de febrero", "El 29 de febrero de 2027", "Abrimos de 10:00 a 13:75.", "We close at 9:60");
  calla("El 29 de febrero de 2028", "El 29 de febrero", "El 30 de noviembre", "In June 31 people came", "Abrimos de 20:00 a 02:00", "Salmo 119:89 y Juan 3:66", "Un vídeo de 25:00 a 30:00", "Ganaron 78:65");
});

test("el bloqueo de mayúsculas puesto", () => {
  ve(/mayúsculas/, "vEN A VERNOS EL SÁBADO", "cOME AND SEE US ON SATURDAY");
  calla("iOS SDK API", "eBay y iPhone", "VEN A VERNOS EL SÁBADO", "La vacuna mRNA COVID");
});

test("un texto que ha perdido los espacios o trae las palabras partidas de un PDF", () => {
  ve(/sin espacios/, "Hola. Abrimostodoslosdíasdelasemana.");
  ve(/partidas/, "La asocia- ción organi- za una excur- sión.");
  calla("Electroencefalografista y anticonstitucionalmente", "#abrimostodoslosdiasdelasemana", "https://bar.es/abrimostodoslosdiasdelasemana", "Clases de pre- y posparto", "Bakgrunn- og hoved- og bi-", "La obra- contempla -dice él- importante- siempre", "我们每天都开门我们每天都开门我们每天都开门我们每天都开门我们每天都开门");
  assert.deepEqual(de("Donaudampfschifffahrtsgesellschaft", { web: "Rechtsschutzversicherungsgesellschaften" }), [], "la web ya usa palabras así de largas");
});

test("enlaces que no llevan a donde se quería", () => {
  ve(/búsqueda/, "https://www.google.com/search?q=bar+pepe&client=firefox", "Mira [nuestro Instagram](https://www.google.es/search?q=bar)");
  ve(/de ejemplo/, "https://example.com", "mailto:name@example.com", "hola@ejemplo.com", "[la carta](https://www.yourdomain.com/carta)");
  calla("https://www.google.com/maps/search/?api=1&query=Plaza", "https://bar.es/search?q=vino", "En los manuales se usa example.com como ejemplo de dirección");
});

test("un número escrito dos veces", () => {
  assert.match(de(1515, { antes: 15, type: "number" })[0], /dos veces/);
  assert.deepEqual(de(16, { antes: 15, type: "number" }), []);
  assert.deepEqual(de(55, { antes: 5, type: "number" }), [], "de 5 a 55 puede ser verdad");
});

test("los comentarios de Google Docs", () => {
  ve(/comentario/, "Hay concierto el sábado.[a]\n\n[a]¿Esto lo ha visto ya Marta?");
  calla("Según el INE [1]\n\n[1] Fuente: INE", "Elige: [a] vino o [b] agua");
});

test("el nombre de un archivo en el sitio del título", () => {
  assert.match(de("IMG_20261204_183012.jpg", { name: "title" })[0], /nombre de un archivo/);
  assert.deepEqual(de("Cómo hacer un .jpg más pequeño", { name: "title" }), []);
  assert.deepEqual(de("foto.jpg", { name: "imagen" }), []);
  assert.deepEqual(de("plano-2.pdf", { name: "name", antes: "plano-1.pdf" }), [], "ahí van archivos");
});

test("un paréntesis que se abre y no se cierra", () => {
  ve(/paréntesis/, "Quedamos en la plaza (junto a la fuente. Hay que venir con botas.");
  calla("En la plaza (junto a la fuente).", "Qué pena :( Otra vez será", "a) vino; b) agua", "Usa `print(` y ya", "[Plaza](https://es.wikipedia.org/wiki/Plaza_(Madrid))", "La carta (está en https://bar.es/carta).", 'Vinos (mira [la lista](https://bar.es/v "Vinos"))', "开门 (每天");
});

test("lo que ya estaba no se dice", () => {
  assert.deepEqual(de("El 31 de noviembre, a las 10", { antes: "El 31 de noviembre" }), []);
  assert.deepEqual(de("El 31 de noviembre", { web: "Hasta el 31 de noviembre" }), []);
});

test("lo que se escapó en la tercera tanda de webs nuevas (24-12)", () => {
  // el comentario pegado detrás de una línea en blanco, o de un trozo de código
  ve(/Google Docs/, "Abrimos hoy.\n[a]\n\n[a]¿Esto lo ha visto ya Marta?");
  calla("[x] Pan\n[x] Vino", "Hoy[a]\n\n[b] Otra cosa");
  // las claves y los nombres de programas que ya hay en la web no son palabras largas suyas
  assert.match(de("Hola. Abrimostodoslosdíasdelasemana.", { web: "StrictHostKeyChecking https://x.es/IEDzyXZIInSZxhcAzNQGXZQWLab" })[0] ?? "", /sin espacios/);
  assert.deepEqual(de("Donaudampfschifffahrtsgesellschaft", { web: "die Rechtsschutzversicherungen" }), []);
  // «nginx -v» en otro párrafo no tiene que ver con las palabras partidas
  ve(/partidas/, "Mira la salida de nginx -v.\n\nLa asocia- ción organi- za una excur- sión.");
});

test("un día que no existe, con la frase siguiendo detrás, y cifras detrás de un mes que no son una fecha (revisión, 25-12)", () => {
  ve(/no existe/, "El 31 de noviembre cerramos por obras.", "The 31st of June we close.");
  calla("En febrero 30 % de descuento.", "In February 30% off.", "En noviembre 31 € la noche.", "In June 31 people came.");
});

test("una escala, un correo y una web largos no son un despiste (revisión, 25-12)", () => {
  calla("Maquetas de trenes a 1:87 y de 1:72.", "Escribe a restaurantelacasadelabuelapaca@bar.es", "Mira restaurantelacasadelabuelapaca.es y reserva");
  ve(/sin espacios/, "Ven a restaurantelacasadelabuelapaca. Te esperamos.");
});

test("un fallo que ya estaba no tapa otro nuevo, ni se repite por ir partido en líneas o con un enlace (revisión, 25-12)", () => {
  assert.match(de("Abrimos a las 13:75 y cerramos a las 22:80", { antes: "Abrimos a las 13:75" })[0] ?? "", /22:80/);
  const viejo = "Quedamos (en [la plaza](https://bar.es/plaza)\njunto a la fuente\n\nOs esperamos";
  assert.deepEqual(de(`${viejo} a todos`, { antes: viejo }), []);
});
