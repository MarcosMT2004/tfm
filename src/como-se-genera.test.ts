// Pruebas de cómo averigua «preparar» la forma de generar una web.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { comoSeGenera } from "./como-se-genera.js";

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

test("comoSeGenera: si no hay ni generador ni index.html, el error explica qué hacer", () => {
  assert.throws(() => comoSeGenera(web({ "README.md": "" })), /index\.html[\s\S]*webs\/.*\.json/);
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
