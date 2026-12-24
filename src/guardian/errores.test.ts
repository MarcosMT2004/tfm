// Errores reales al generar webs, sacados del estudio de cambios de clientes (ampliación 1, parte 2), con los
// nombres cambiados por otros inventados (el banco completo, con la web entera, está en casos-reales.test.ts).
// Antes, en todos estos el Guardián solo decía «con este cambio la web no se puede generar». npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { explicarError } from "./errores.js";
import { avisosDelDetector } from "./mensaje.js";

test("errores: código de la web dentro de un texto ({% … %}) que el editor ha estropeado (Jekyll, caso real)", () => {
  // El editor del panel convirtió «masa.md» en un enlace dentro de {%- include_relative masa.md %}
  const log = "  Liquid Exception: Invalid syntax for include tag. File contains invalid characters or sequences: [masa.md](http://masa.md) Valid syntax: {% include_relative file.ext %} in _ingredients/receta-1.md";
  const e = explicarError(log)!;
  assert.match(e.que, /código de la web/);
  assert.match(e.que, /\[masa\.md\]\(http:\/\/masa\.md\)/);
  assert.match(e.hacer, /como estaba/);
});

test("errores: foto que la web no encuentra (Astro ImageNotFound, caso real con una dirección pegada a mano)", () => {
  const log = "[ImageNotFound] [commonjs--resolver] Could not find requested image `[https:/raw.githubusercontent.com/x/y/main/public/fotos/foto-1.jpg`. Does it exist?";
  const e = explicarError(log)!;
  assert.match(e.que, /no encuentra la foto «foto-1\.jpg»/);
  assert.match(e.hacer, /elígela desde el panel/i);
});

test("errores: algo que se nombra y no existe en la web (un autor escrito a mano, caso real)", () => {
  const log = "20:08:21   ├─ /blog/page/1/index.htmlEntry authors → ana perez was not found.\n[ERROR] Error: [Blog Page 1] Author not found for slug: \"ana perez\" in post \"undefined\".";
  const e = explicarError(log)!;
  assert.match(e.que, /«ana perez» no existe/);
  assert.match(e.hacer, /escríbelo igual que uno de los que ya hay/);
});

test("errores: falta un dato que la página da por hecho (Cannot read properties of undefined, dos casos reales)", () => {
  const e = explicarError("contactos/index.html\nCannot read properties of undefined (reading 'replace')\n  Stack trace:\n    at enlaceTel (file:///x/contactos.astro.mjs:11:52)")!;
  assert.match(e.que, /falta un dato/);
  assert.match(e.hacer, /rellena todos los campos/);
});

test("errores: la web tiene su propia revisión y la dice con sus palabras (caso real: «missing photo»)", () => {
  const log = "> node scripts/revisar-catalogo.mjs\nrizada.json: missing photo undefined\nrizada.json: photo description missing\n";
  const e = explicarError(log)!;
  assert.match(e.que, /rizada\.json: missing photo/);
});

test("errores: lo que no se reconoce no se inventa", () => {
  assert.equal(explicarError("Error: algo raro\n    at foo (bar.js:1:1)"), undefined);
});

test("errores: Astro con «Did not match union» dice qué dato falta en vez de copiar el texto técnico (caso real)", () => {
  const log = `[InvalidContentEntryDataError] peces → espadin-verde data does not match collection schema.

  ****: Did not match union.
> Expected type \`{ origin: string; juvenileAppearance: string; mainImage: string } | { origin: string }\`
> Received \`{ "commonName": "Espadín verde", "plantSafe": true, "draft": false }\`

  Hint:
    See https://docs.astro.build/en/guides/content-collections/`;
  const a = avisosDelDetector([{ tipo: "frenado", firma: "frenado", detalle: "" }], log, [{ etiqueta: "Common Name", ruta: ["commonName"] } as any]);
  assert.equal(a.length, 1);
  assert.match(a[0].que, /falta «origin»/);
  assert.doesNotMatch(a[0].que + a[0].donde, /Expected type|Received/);
});

test("errores: si al generar sale un error conocido, el aviso dice qué pasa en vez de «no se puede generar»", () => {
  const log = "[ImageNotFound] Could not find requested image `../../assets/images/News/img2017.jpeg`. Does it exist?";
  const a = avisosDelDetector([{ tipo: "no-publica", firma: "no-publica", detalle: "" }], log, [{ etiqueta: "Foto", ruta: ["foto"] } as any]);
  assert.equal(a.length, 1);
  assert.equal(a[0].grave, true);
  assert.match(a[0].que, /img2017\.jpeg/);
});

test("errores: el panel guarda una fecha sin comillas y las demás las llevan (Jekyll, web nueva del 22-12)", () => {
  // en YAML, 2022-09-18 es una fecha y "2022-09-18" un texto: al ordenar mezclados, Jekyll se para
  const e = explicarError("Liquid Exception: Liquid error (line 14): comparison of Array with Array failed in pages/artigos/index.html")!;
  assert.match(e.que, /ordenar/);
  assert.match(e.hacer, /quien te lleva la web/);
  assert.doesNotMatch(e.que, /código de la web/);
});
