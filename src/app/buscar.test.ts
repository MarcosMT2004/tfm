// Pruebas de «buscar y cambiar en todas las webs» (ronda 8, función 5).
import { test } from "node:test";
import assert from "node:assert/strict";
import { buscarEnTextos, cambiarTexto, trozo } from "./buscar.js";

const textos = [
  { archivo: "a.json", formato: "json" as const, ruta: ["pie"], etiqueta: "Portada › Pie", valor: "© 2025 Panadería Luna. Horario 2025" },
  { archivo: "a.json", formato: "json" as const, ruta: ["lema"], etiqueta: "Portada › Lema", valor: "Pan de leña" },
];

test("buscarEnTextos: sin fijarse en tildes ni mayúsculas, y cuenta cada vez que sale", () => {
  assert.deepEqual(buscarEnTextos(textos, "PANADERIA").map((r) => [r.etiqueta, r.veces]), [["Portada › Pie", 1]]);
  assert.equal(buscarEnTextos(textos, "2025")[0].veces, 2);
  assert.deepEqual(buscarEnTextos(textos, "  "), []);
  assert.deepEqual(buscarEnTextos(textos, "luna ("), []);
});

test("cambiarTexto: cambia todas las veces, tal cual se escribe lo nuevo", () => {
  assert.equal(cambiarTexto(textos[0].valor, "2025", "2026"), "© 2026 Panadería Luna. Horario 2026");
  assert.equal(cambiarTexto("Panadería luna", "panaderia LUNA", "Horno $& Sol"), "Horno $& Sol");
  assert.equal(cambiarTexto("Cafe\u0301 solo", "café", "Té"), "Té solo"); // la tilde guardada como letra aparte
});

test("trozo: lo de alrededor, para reconocerlo de un vistazo", () => {
  const largo = `${"a ".repeat(60)}teléfono 600${" b".repeat(60)}`;
  const t = trozo(largo, "600");
  assert.equal(t.encontrado, "600");
  assert.ok(t.antes.startsWith("…") && t.antes.length < 50 && t.despues.endsWith("…"));
});
