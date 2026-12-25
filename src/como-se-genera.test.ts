// Pruebas de cómo averigua «preparar» la forma de generar una web.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { comoSeGenera, errorAlGenerar, flujoQuePublica } from "./como-se-genera.js";

function web(archivos: Record<string, string>): string {
  const d = mkdtempSync(join(tmpdir(), "web-"));
  for (const [f, t] of Object.entries(archivos)) {
    mkdirSync(join(d, f, ".."), { recursive: true });
    writeFileSync(join(d, f), t);
  }
  return d;
}

test("comoSeGenera: una web con «npm run build» se genera con él", () => {
  const r = comoSeGenera(web({ "package.json": JSON.stringify({ scripts: { build: "astro build" } }) }));
  assert.equal(r.construir, "npm run build");
});

test("comoSeGenera: una web con build.py se genera con Python", () => {
  assert.equal(comoSeGenera(web({ "build/build.py": "" })).construir, "{python} build/build.py");
});

test("comoSeGenera: una web de HTML ya hecho (index.html, sin generador) no se genera: se sirve tal cual", () => {
  const r = comoSeGenera(web({ "index.html": "<h1>Hola</h1>", "datos/a.json": "[]" }));
  assert.equal(r.construir, "");
  assert.equal(r.salida, ".");
  assert.match(r.nota, /no se genera/i);
});

test("comoSeGenera: si no hay ni generador ni index.html, el error dice qué hacer en la app, sin mandar a editar archivos", () => {
  assert.throws(() => comoSeGenera(web({ "README.md": "" })), /index\.html[\s\S]*Qué hacer: [\s\S]*«Orden que genera la web»/);
});

// 23-12: al poner el Guardián desde cero en una web con build.mjs (como las que crea la propia app), no se reconocía
test("comoSeGenera: una web con un build.mjs suelto, sin package.json, se genera con Node", () => {
  assert.equal(comoSeGenera(web({ "build.mjs": "" })).construir, "node build.mjs");
  assert.equal(comoSeGenera(web({ "scripts/build.js": "" })).construir, "node scripts/build.js");
  assert.equal(comoSeGenera(web({ "build.js": "", "index.html": "" })).construir, "", "con la página ya hecha, build.js suele ser otra cosa");
});

test("comoSeGenera: si la web ya trae .guardian.json, se genera como dice él; y la orden escrita a mano manda sobre todo", () => {
  const d = web({ ".guardian.json": JSON.stringify({ construir: "node hacer.mjs" }), "build.mjs": "" });
  assert.equal(comoSeGenera(d).construir, "node hacer.mjs");
  assert.equal(comoSeGenera(d, "hugo").construir, "hugo");
});

test("comoSeGenera: una web de Jekyll (con _config.yml) se genera con Jekyll aunque tenga index.html, y sale en _site", () => {
  // como la de la boda (Juan-y-noelia/wedding): GitHub Pages la genera sola con Jekyll al subir cambios
  const r = comoSeGenera(web({ "_config.yml": "title: Boda", "index.html": "{{ site.title }}", "_data/boda.yml": "a: 1" }));
  assert.equal(r.construir, "jekyll build");
  assert.equal(r.salida, "_site");
});

test("comoSeGenera: una web de Jekyll con Gemfile usa las versiones de su Gemfile", () => {
  const r = comoSeGenera(web({ "_config.yml": "", "Gemfile": "gem 'jekyll'", "index.md": "# Hola" }));
  assert.equal(r.construir, "bundle exec jekyll build");
  assert.equal(r.salida, "_site");
});

const flujo = (run: string) => `on:\n  push:\n    branches: [main]\njobs:\n  d:\n    steps:\n      - uses: actions/checkout@v4\n${run}\n      - uses: actions/deploy-pages@v4\n`;

test("comoSeGenera: si su flujo de publicar ejecuta un programa suyo, ese es el que la genera (webs nuevas, 22-12)", () => {
  // dos webs de 15 parecían «HTML ya hecho», pero al publicarse pasan un programa que mete los datos en las páginas:
  // sin él, el Guardián no veía ningún cambio y decía «no aparece en la web» en todos
  const node = web({ "index.html": "", "scripts/construir.mjs": "", ".github/workflows/deploy.yml": flujo("      - run: sleep 25\n      - run: node scripts/construir.mjs") });
  assert.equal(comoSeGenera(node).construir, "node scripts/construir.mjs");
  assert.match(comoSeGenera(node).nota, /scripts\/construir\.mjs/);
  // las órdenes de varias líneas también; las pruebas y revisiones no generan nada
  const py = web({ "index.html": "", "scripts/base.py": "", "scripts/test_base.py": "", "scripts/validate.mjs": "", ".github/workflows/deploy.yml": flujo("      - run: |\n          python scripts/base.py\n          python scripts/test_base.py\n          node scripts/validate.mjs\n          node scripts/no-existe.mjs") });
  assert.equal(comoSeGenera(py).construir, "{python} scripts/base.py");
  // un flujo que no publica (una tarea suelta) no cuenta
  const otro = web({ "index.html": "", "scripts/importar.mjs": "", ".github/workflows/importar.yml": "on: workflow_dispatch\njobs:\n  d:\n    steps:\n      - run: node scripts/importar.mjs\n" });
  assert.equal(comoSeGenera(otro).construir, "");
});

test("comoSeGenera: un .guardian.json mal escrito se explica, no sale el error de JavaScript", () => {
  assert.throws(() => comoSeGenera(web({ ".guardian.json": "{ construir: }", "index.html": "" })), /\.guardian\.json.*mal escrito[^]*\nQué hacer: /);
});

test("errorAlGenerar: se queda con el final de lo que dijo la web, que es donde está el error, y acaba con qué hacer", () => {
  const t = errorAlGenerar("npm run build", "línea de siempre\n".repeat(500) + "Error: falta la foto");
  assert.ok(t.length < 2500);
  assert.match(t, /Error: falta la foto\nLa web no se genera ni sin tocar nada \(«npm run build»\)\.\nQué hacer: [^\n]+$/);
});

test("flujoQuePublica: el de la web, no los que pone el Guardián aunque nombren «main» (25-12)", () => {
  const subirA = (rama: string) => `on:\n  push:\n    branches: [${rama}]\n`;
  const d = web;
  const miCambio = subirA("codigo") + "  pull_request:\n    branches: [main]\n";
  assert.equal(flujoQuePublica(d({ "guardian.yml": subirA("contenido, main"), "mi-cambio.yml": miCambio })), undefined);
  assert.equal(flujoQuePublica(d({ "mi-cambio.yml": miCambio, "publicar.yml": subirA("main") })), "publicar.yml");
  assert.equal(flujoQuePublica(d({ "otro.yml": miCambio, "publicado.yml": subirA("main") })), "publicado.yml");
  assert.equal(flujoQuePublica("no-existe"), undefined);
});
