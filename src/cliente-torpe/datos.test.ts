// Pruebas de leer y escribir los archivos del panel (casos raros que salieron en la revisión del 12-12).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { escribirDatos, leerDatos } from "./datos.js";

const archivo = (texto: string, nombre = "a.md") => {
  const f = join(mkdtempSync(join(tmpdir(), "datos-")), nombre);
  writeFileSync(f, texto);
  return f;
};

test("leerDatos: una entrada con la cabecera vacía («---» seguido de «---») tiene solo el texto", () => {
  // pasa cuando el cliente vacía todos los campos: Pages CMS quita los vacíos al guardar
  assert.deepEqual(leerDatos(archivo("---\n---\nHola"), "yaml-frontmatter"), { body: "Hola" });
});

test("leerDatos: un JSON guardado con BOM (como hace el Bloc de notas de Windows) se lee igual", () => {
  assert.deepEqual(leerDatos(archivo('﻿{"a": 1}', "a.json"), "json"), { a: 1 });
});

test("leerDatos y escribirDatos: una entrada Markdown se queda igual tras leerla y escribirla", () => {
  const f = archivo("---\ntitle: Hola\n---\nTexto\n");
  escribirDatos(f, "yaml-frontmatter", leerDatos(f, "yaml-frontmatter"));
  assert.equal(readFileSync(f, "utf-8"), "---\ntitle: Hola\n---\nTexto\n");
});

test("cabecera vacía y una raya «---» más abajo: la raya es del texto (samanasevanasite, 23-12)", () => {
  const ruta = join(mkdtempSync(join(tmpdir(), "datos-")), "a.md");
  const texto = "## Novedades\n\n*Desde: hoy* sigue abierto: ven.\n\n---\n\nFin\n";
  writeFileSync(ruta, `---\n---\n${texto}`);
  assert.deepEqual(leerDatos(ruta, "yaml-frontmatter"), { body: texto });
});
