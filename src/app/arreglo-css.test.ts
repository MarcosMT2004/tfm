// Ronda 5, mejora 3: arreglar en el CSS lo que el panel no puede impedir (con lo que encontró «localizar»).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { arreglosLocalizados, bloqueCss, hojaPrincipal } from "./arreglo-css.js";

test("arreglosLocalizados: junta los arreglos de una línea que encontró el Cliente Torpe, sin repetir", () => {
  const d = mkdtempSync(join(tmpdir(), "res-"));
  mkdirSync(join(d, "web-inicio"));
  writeFileSync(join(d, "web-inicio/informe.md"), "ninguna regla lo evita; con «overflow-wrap: anywhere;» en a.link deja de salirse\nlo provoca «p { white-space: nowrap }» de portada.css; con «white-space: normal;» en p.x deja de salirse\ncon «overflow-wrap: anywhere;» en a.link deja de salirse\ncon «overflow-wrap: anywhere;» en h2.titulo em deja de salirse");
  const a = arreglosLocalizados(join(d, "web"));
  assert.deepEqual(a, { "overflow-wrap: anywhere": ["a.link", "h2.titulo em"], "white-space: normal": ["p.x"] });
});

test("bloqueCss: una regla por arreglo, con un comentario que dice de dónde sale", () => {
  const css = bloqueCss({ "overflow-wrap: anywhere": ["a.link", "h2.titulo em"] }, "2026-12-12");
  assert.match(css, /Guardián \(2026-12-12\)/);
  assert.match(css, /a\.link,\nh2\.titulo em \{ overflow-wrap: anywhere; \}/);
});

test("hojaPrincipal: la primera hoja de estilos propia de la portada (sin fuentes ni ?v=)", () => {
  const html = '<link rel="stylesheet" href="fuentes/fuentes.css"><link rel="stylesheet" href="https://cdn.x/a.css"><link rel="stylesheet" href="css/site.css?v=360f7c91">';
  assert.equal(hojaPrincipal(html), "css/site.css");
  assert.equal(hojaPrincipal("<p>sin estilos</p>"), undefined);
});

test("arreglosLocalizados: no coge los de otra web que se llame parecido", () => {
  const d = mkdtempSync(join(tmpdir(), "res-"));
  for (const [c, sel] of [["tierra", "a.mia"], ["tierra-inicio", "a.pasada"], ["tierra-llana", "a.ajena"], ["tierra-llana-hoy", "a.ajena2"], ["tierras", "a.otra"]]) {
    mkdirSync(join(d, c));
    writeFileSync(join(d, c, "informe.md"), `con «overflow-wrap: anywhere;» en ${sel} deja de salirse`);
  }
  assert.deepEqual(arreglosLocalizados(join(d, "tierra"), [join(d, "tierra"), join(d, "tierra-llana")]), { "overflow-wrap: anywhere": ["a.mia", "a.pasada"] });
});
