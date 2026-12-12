// Pruebas de cómo se cuenta lo que ha cambiado el cliente.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { cambioCorto, diferencias } from "./cambios.js";

const PANEL = `content:
  - name: noticias
    label: Novedades
    type: file
    path: datos/noticias.json
    format: json
    list: true
    fields:
      - { name: titulo, label: Título, type: string }
      - { name: foto, label: Foto, type: image }
`;

function web(noticias: object[]): string {
  const d = mkdtempSync(join(tmpdir(), "cambios-"));
  mkdirSync(join(d, "datos"));
  writeFileSync(join(d, ".pages.yml"), PANEL);
  writeFileSync(join(d, "datos/noticias.json"), JSON.stringify(noticias));
  return d;
}

test("diferencias: en un archivo que es una lista entera («list: true», como Tierra Llana) se dice qué campo de qué elemento cambió", () => {
  const antes = web([{ titulo: "Uno", foto: "img/a.jpg" }, { titulo: "Dos", foto: "img/b.jpg" }]);
  const despues = web([{ titulo: "Uno", foto: "img/nueva.jpg" }, { titulo: "Dos", foto: "img/b.jpg" }]);
  const { cambios } = diferencias(antes, despues, ".pages.yml");
  assert.equal(cambios.length, 1);
  assert.equal(cambios[0].etiqueta, "Novedades (nº 1) › Foto");
  assert.deepEqual(cambios[0].ruta, [0, "foto"]);
  assert.equal(cambios[0].def?.type, "image");
});

test("cambioCorto: en un texto largo enseña el trozo donde cambia, no el principio (que es igual)", () => {
  const antes = "Durante tres días las asociaciones mostrarán y venderán sus productos en la plaza mayor del pueblo.";
  const despues = "Durante tres días las asociaciones mostrarán y venderán sus productos en la plaza nueva del pueblo.";
  const [a, d] = cambioCorto(antes, despues);
  assert.notEqual(a, d);
  assert.match(a, /mayor/);
  assert.match(d, /nueva/);
  assert.match(a, /^«…/);
});

test("cambioCorto: los textos cortos y los que no son texto salen como siempre", () => {
  assert.deepEqual(cambioCorto("600 123 456", "600 123 457"), ["«600 123 456»", "«600 123 457»"]);
  assert.deepEqual(cambioCorto(undefined, 3), ["(nada)", "«3»"]);
});
