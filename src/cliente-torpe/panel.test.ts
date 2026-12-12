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
