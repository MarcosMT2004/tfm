// Pruebas de «Páginas legales» (ronda 10, función 3).
import { test } from "node:test";
import assert from "node:assert/strict";
import { aHtml, aMarkdown, faltan, queDetecta, textoLegal, type DatosLegales } from "./textos.js";

const BAR: DatosLegales = { titular: "Ejemplo Bar, S. L.", nif: "B00000000", domicilio: "Calle Mayor 1, Madridejos", correo: "hola@bar.example", web: "https://bar.example", actividad: "un bar", formulario: true, conservacion: "un año", servicios: [] };
const todo = (d: DatosLegales, cual: "aviso-legal" | "privacidad" | "cookies") => aMarkdown(textoLegal(cual, d));

test("el aviso legal lleva lo que pide el artículo 10 de la LSSI", () => {
  const t = todo({ ...BAR, registro: "Registro Mercantil de Toledo, tomo 1", colegio: "Colegio de Prueba, n.º 12", autorizacion: "Junta, exp. 3" }, "aviso-legal");
  for (const x of ["Ejemplo Bar, S. L.", "B00000000", "Calle Mayor 1", "hola@bar.example", "Registro Mercantil de Toledo", "Colegio de Prueba", "Junta, exp. 3", "34/2002"]) assert.ok(t.includes(x), x);
});

test("lo opcional que no se rellena no deja huecos; lo obligatorio se marca", () => {
  const t = todo({ ...BAR, nif: "" }, "aviso-legal");
  assert.ok(!/Registro|Colegio|undefined/.test(t));
  assert.match(t, /\[FALTA: el NIF\]/);
  assert.deepEqual(faltan({ ...BAR, nif: " ", correo: "" }), ["el NIF", "el correo"]);
  assert.deepEqual(faltan(BAR), []);
});

test("la privacidad cuenta para qué, con qué base, cuánto tiempo, a quién y los derechos", () => {
  const t = todo({ ...BAR, recibe: "Formspree" }, "privacidad");
  for (const x of ["Para qué", "artículo 6.1", "un año", "Formspree", "Agencia Española de Protección de Datos", "acceder", "decisiones automatizadas"]) assert.ok(t.includes(x), x);
});

test("sin formulario no se habla de formularios, y el boletín pide permiso aparte", () => {
  assert.ok(!/formulario/i.test(todo({ ...BAR, formulario: false }, "privacidad")));
  assert.match(todo({ ...BAR, boletin: true }, "privacidad"), /boletín[\s\S]*consentimiento/i);
});

test("sin servicios de otros, la web no usa cookies y no hace falta el aviso", () => {
  assert.match(todo(BAR, "cookies"), /no usa cookies/);
});

test("con Google Analytics: qué cookies son, cuánto duran, quién las pone y cómo quitarlas", () => {
  const t = todo({ ...BAR, servicios: ["analytics"] }, "cookies");
  for (const x of ["_ga", "2 años", "Google Ireland", "rechazar", "2023/1795"]) assert.ok(t.includes(x), x);
  assert.match(todo({ ...BAR, servicios: ["analytics"] }, "privacidad"), /Google Ireland/);
});

test("lo que vio el examen marca solo las casillas", () => {
  const p = (x: object) => ({ formularios: 0, terceros: [], cookiesDeFuera: [], ...x });
  assert.deepEqual(queDetecta([p({ formularios: 1, terceros: ["www.googletagmanager.com", "fonts.gstatic.com"] }), p({ terceros: ["www.youtube.com"] })]), { formulario: true, servicios: ["analytics", "youtube", "fuentes"] });
  assert.deepEqual(queDetecta([p({ terceros: ["www.youtube-nocookie.com", "cdn.otra.example"] })]), { formulario: false, servicios: [] });
});

test("lo escrito no puede meter código en la página", () => {
  const h = aHtml(textoLegal("aviso-legal", { ...BAR, titular: '<script>alert(1)</script> & "Hijos"' }));
  assert.ok(!h.includes("<script>"));
  assert.ok(h.includes("&lt;script&gt;"));
});
