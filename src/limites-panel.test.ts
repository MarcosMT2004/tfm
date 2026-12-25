// Lo que hay en la web, ¿cabe en su propio panel? Si no, el cliente no puede guardar (Pages CMS se lo impide).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fallosDelPanel } from "./limites-panel.js";

test("dice qué campo se pasa, con el nombre que ve el cliente en su panel", () => {
  const d = mkdtempSync(join(tmpdir(), "limites-"));
  writeFileSync(join(d, ".pages.yml"), `content:
  - name: inicio
    label: Portada
    type: file
    path: inicio.json
    fields:
      - { name: titulo, label: Título, type: string, required: true, options: { maxlength: 10 } }
      - { name: web, label: Web, type: string, pattern: "^https://" }
      - name: platos
        label: Platos
        type: object
        list: { max: 2 }
        fields:
          - { name: nombre, label: Nombre, type: string, required: true, options: { maxlength: 5 } }
`);
  const con = (datos: unknown) => (writeFileSync(join(d, "inicio.json"), JSON.stringify(datos)), fallosDelPanel(d, ".pages.yml"));
  assert.deepEqual(con({ titulo: "Corto", web: "https://x", platos: [{ nombre: "Pan" }] }), []);
  assert.deepEqual(con({ titulo: "Demasiado largo", platos: [{ nombre: "Pan" }, { nombre: "Croquetas" }, {}] }), [
    "Portada › Título: tiene 15 letras y caben 10",
    "Portada › Platos: hay 3 y caben 2",
    "Portada › Platos › 2 › Nombre: tiene 9 letras y caben 5",
    "Portada › Platos › 3 › Nombre: falta, y es obligatorio",
  ]);
  assert.equal(con({ titulo: "Corto", web: "ftp" }).length, 1);
});

test("un archivo o un panel que no se puede leer se dice, en vez de tirar la pantalla «Entregar»", () => {
  const d = mkdtempSync(join(tmpdir(), "limites-"));
  writeFileSync(join(d, ".pages.yml"), "content:\n  - { name: a, label: Portada, type: file, path: a.json, fields: [{ name: t, type: string }] }\n");
  writeFileSync(join(d, "a.json"), "{ roto");
  assert.deepEqual(fallosDelPanel(d, ".pages.yml"), ["Portada: el archivo a.json está mal escrito y no se puede leer"]);
  writeFileSync(join(d, ".pages.yml"), "content: [ {");
  assert.deepEqual(fallosDelPanel(d, ".pages.yml"), [".pages.yml: está mal escrito y no se puede leer"]);
});
