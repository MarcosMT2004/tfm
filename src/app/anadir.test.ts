// Revisión del código del 23-12-2026: «Añadir web» borra la copia anterior antes de hacer la nueva.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { anadir } from "./paginas/anadir.js";

test("anadir: si se elige la propia copia, no se borra: se dice", () => {
  const copia = "webs-de-prueba/prueba-de-anadir";
  mkdirSync(copia, { recursive: true });
  writeFileSync(`${copia}/index.html`, "<p>hola</p>");
  try {
    assert.match(anadir({ origen: copia, modo: "rapido" }).error ?? "", /ya es la copia/);
    assert.ok(existsSync(`${copia}/index.html`), "sigue estando");
    assert.match(anadir({ origen: ".", nombre: "prueba de anadir" }).error ?? "", /dentro de esa carpeta/);
    assert.ok(existsSync(`${copia}/index.html`), "sigue estando");
  } finally {
    rmSync(copia, { recursive: true, force: true });
  }
});
