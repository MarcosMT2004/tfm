// Pruebas de la mejora 8 de la ronda 6 (2026-12-16): accesibilidad en cada cambio.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { avisosDeAccesibilidad, revisarAccesibilidad } from "./accesibilidad.js";

test("avisosDeAccesibilidad: solo lo que empeora con el cambio, en palabras normales", () => {
  const avisos = avisosDeAccesibilidad({ "color-contrast": { nodos: 2, ejemplo: "" } }, { "color-contrast": { nodos: 3, ejemplo: "<p class=lema>Pan</p>" }, "frame-title": { nodos: 1, ejemplo: "<iframe>" }, "heading-order": { nodos: 1, ejemplo: "" } }, "/");
  assert.equal(avisos.length, 3);
  assert.ok(avisos.every((a) => !a.grave), "no frena: es un aviso leve");
  assert.match(avisos[0].que, /1 texto nuevo se lee mal/);
  assert.match(avisos.map((a) => a.que).join(" | "), /vídeo o mapa pegado sin título/);
  assert.equal(avisosDeAccesibilidad({ "color-contrast": { nodos: 3, ejemplo: "" } }, { "color-contrast": { nodos: 3, ejemplo: "" } }, "/").length, 0, "lo que ya estaba mal no es culpa del cambio");
});

test("avisosDeAccesibilidad: lo que ya mira «velocidad y Google» (fotos sin texto, idioma, título) no se repite", () => {
  assert.deepEqual(avisosDeAccesibilidad({}, { "image-alt": { nodos: 2, ejemplo: "" }, "html-has-lang": { nodos: 1, ejemplo: "" }, "document-title": { nodos: 1, ejemplo: "" } }, "/"), []);
});

test("revisarAccesibilidad: pasa axe-core en una página de verdad (en el navegador)", { timeout: 60_000 }, async () => {
  const web = mkdtempSync(join(tmpdir(), "a11y-"));
  writeFileSync(join(web, "index.html"), `<!doctype html><html lang="es"><head><title>Bar</title></head><body><main><h1>Bar</h1><p style="color:#eee;background:#fff">Texto casi invisible</p><iframe src="about:blank"></iframe></main></body></html>`);
  const r = await revisarAccesibilidad(web, "index.html");
  assert.ok(r["color-contrast"]?.nodos >= 1, JSON.stringify(r));
  assert.ok(r["frame-title"]?.nodos >= 1, JSON.stringify(r));
});
