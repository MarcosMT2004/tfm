// Pruebas del PDF del examen (ronda 8, función 6).
import { test } from "node:test";
import assert from "node:assert/strict";
import { htmlDelExamen, sitio } from "./informe.js";

test("sitio: la portada por su nombre y las direcciones largas, recortadas", () => {
  assert.equal(sitio("/"), "La portada");
  assert.equal(sitio("https://www.x.es/ca%C3%B1a"), "x.es/caña");
  assert.equal(sitio("/%E0%A4%A"), "/%E0%A4%A");
  assert.equal(sitio(`/${"a".repeat(90)}`).length, 58);
});

test("htmlDelExamen: lo que viene de la web examinada sale como texto, nunca como código", () => {
  const h = htmlDelExamen({ url: "https://x.es/", fecha: "2026-12-22T10:00:00Z", nota: 40, areas: [{ id: "google", nombre: "En Google", nota: 40 }], hallazgos: [{ id: "x", area: "google", peso: "importante", que: "<script>a</script>", porque: "b", arreglo: "c", donde: ["/<img src=x>"] }], bien: [], paginas: 1 }, { nombre: "<b>yo</b>" });
  assert.doesNotMatch(h, /<script>a|<img src=x>|<b>yo/);
  assert.match(h, /22 de diciembre de 2026/);
  assert.match(h, /Necesita un repaso/);
});
