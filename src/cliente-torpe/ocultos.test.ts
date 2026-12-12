// Pruebas de los datos que el panel no muestra (npm test). Pages CMS, al guardar, reescribe el archivo
// solo con los campos del panel: lo demás se pierde (salvo con «settings.content.merge: true»).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { clavesSinCampo, datosSinCampo, guardaTodo } from "./ocultos.js";
import { aplicarReglas } from "./reglas.js";
import YAML from "yaml";

function web(panelExtra = ""): string {
  const dir = mkdtempSync(join(tmpdir(), "ocultos-"));
  mkdirSync(join(dir, "src/pages"), { recursive: true });
  mkdirSync(join(dir, "datos"));
  writeFileSync(join(dir, ".pages.yml"), `${panelExtra}content:
  - name: paginas
    label: Páginas
    type: collection
    path: src/pages
    fields:
      - { name: title, type: string }
      - { name: body, type: rich-text }
  - name: inicio
    type: file
    path: datos/inicio.json
    fields:
      - { name: titulo, type: string }
      - name: obras
        type: object
        list: true
        fields:
          - { name: nombre, type: string }
`);
  writeFileSync(join(dir, "src/pages/legal.md"), "---\ntitle: Aviso legal\nkind: legal\ndraft: false\n---\nTexto\n");
  writeFileSync(join(dir, "src/pages/otra.md"), "---\ntitle: Otra\nkind: libre\n---\nTexto\n");
  writeFileSync(join(dir, "datos/inicio.json"), JSON.stringify({ titulo: "Hola", obras: [{ nombre: "A", año: 2020 }] }));
  return dir;
}

test("datosSinCampo: encuentra lo que hay en los datos y el panel no describe, una vez por sitio", () => {
  const r = datosSinCampo(web(), ".pages.yml").map((x) => `${x.seccion}|${x.clave}|${x.archivos.length}`);
  assert.deepEqual(r, ["Páginas|kind|2", "Páginas|draft|1", "inicio|obras[].año|1"]);
});

test("guardaTodo: con «settings.content.merge: true» Pages CMS no borra nada", () => {
  assert.equal(guardaTodo(web(), ".pages.yml"), false);
  assert.equal(guardaTodo(web("settings:\n  content:\n    merge: true\n"), ".pages.yml"), true);
});

test("aplicarReglas: la regla «merge» activa settings.content.merge sin tocar los demás ajustes", () => {
  const panel = "settings:\n  hide: true\ncontent:\n  - name: paginas\n    type: collection\n    path: src/pages\n    fields:\n      - { name: title, type: string }\n";
  const yml = aplicarReglas(panel, [{ campo: "(todo el panel)", defRuta: { entrada: -1, nombres: [] }, clave: "merge", valor: true, porque: "", origen: "datos de la web" }]);
  const p = YAML.parse(yml);
  assert.equal(p.settings.hide, true);
  assert.equal(p.settings.content.merge, true);
  assert.equal(p.content[0].fields[0].name, "title");
});

test("clavesSinCampo: en un archivo que es una lista entera mira cada elemento", () => {
  assert.deepEqual(clavesSinCampo([{ titulo: "Uno", interno: 1 }, { titulo: "Dos" }], [{ name: "titulo", type: "string" }]), ["[].interno"]);
});
