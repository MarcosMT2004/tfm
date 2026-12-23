// Pruebas de leer el panel (revisión del 12-12).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { leerPanel } from "./panel.js";

test("leerPanel: en un archivo que es una lista entera («list: true» en la entrada) los campos son los del primer elemento", () => {
  // como las noticias de Tierra Llana: datos/noticias.json es [ {titulo, foto}, … ]
  const d = mkdtempSync(join(tmpdir(), "panel-"));
  mkdirSync(join(d, "datos"));
  writeFileSync(join(d, "datos/noticias.json"), JSON.stringify([{ titulo: "Uno", foto: "/img/a.jpg" }, { titulo: "Dos", foto: "/img/b.jpg" }]));
  writeFileSync(join(d, ".pages.yml"), "content:\n  - name: noticias\n    type: file\n    path: datos/noticias.json\n    list: true\n    fields:\n      - { name: titulo, type: string }\n      - { name: foto, type: image }\n");
  assert.deepEqual(leerPanel(d, ".pages.yml").campos.map((c) => c.ruta), [[0, "titulo"], [0, "foto"]]);
});

test("leerPanel: una salida de fotos relativa («../../assets/images», la que usa Astro) se deja tal cual, sin «/» delante", () => {
  // como el taller de costura: con «/../../assets/images/x.png» Astro no encuentra la foto y no publica
  const d = mkdtempSync(join(tmpdir(), "panel-"));
  writeFileSync(join(d, "a.json"), "{}");
  writeFileSync(join(d, ".pages.yml"), "media:\n  input: src/assets/images\n  output: ../../assets/images\ncontent:\n  - name: a\n    type: file\n    path: a.json\n    fields:\n      - { name: foto, type: image }\n");
  assert.deepEqual(leerPanel(d, ".pages.yml").medios, [{ name: "", input: "src/assets/images", output: "../../assets/images" }]);
});

import { textoDelPanel } from "./panel.js";

test("panel: una clave repetida en .pages.yml no tira la herramienta; vale la última, como en Pages CMS (caso real del estudio)", () => {
  // Pages CMS lee .pages.yml con js-yaml en modo «json»: si una clave sale dos veces, gana la última.
  // Una web real del estudio (ampliación 1) tenía «content:» dos veces y el Guardián se caía al leerla.
  const p = textoDelPanel("media: public\ncontent:\n  - name: viejo\ncontent:\n  - name: blog\n    path: src/content/blog\n");
  assert.deepEqual(p.content.map((c: any) => c.name), ["blog"]);
});

test("fotos en la raíz de la web («output: /»): la dirección es «/foto.jpg», no «//foto.jpg» (webs nuevas del 22-12)", () => {
  const d = mkdtempSync(join(tmpdir(), "panel-"));
  writeFileSync(join(d, "a.json"), "{}");
  writeFileSync(join(d, ".pages.yml"), "media:\n  input: public\n  output: /\ncontent:\n  - name: a\n    type: file\n    path: a.json\n    fields:\n      - { name: foto, type: image }\n");
  assert.equal(leerPanel(d, ".pages.yml").medios[0].output, "");
});

test("un panel mal escrito dice en qué línea, sin inglés (3 de 72 webs buscadas el 23-12)", () => {
  assert.throws(() => textoDelPanel("content:\n  - name: a: b\n"), /El archivo del panel \(\.pages\.yml\) está mal escrito en la línea 2: «- name: a: b»/);
});

test("fotos con la ruta sin barra delante («output: assets/images», Jekyll): se dejan como las escribe Pages CMS (webs nuevas del 23-12)", () => {
  const d = mkdtempSync(join(tmpdir(), "panel-"));
  writeFileSync(join(d, ".pages.yml"), "media:\n  input: assets/images\n  output: assets/images/\ncontent: []\n");
  assert.equal(leerPanel(d, ".pages.yml").medios[0].output, "assets/images");
});
