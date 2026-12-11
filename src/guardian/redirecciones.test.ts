// Pruebas de la idea 3 (npm test): si una página cambia de dirección, los enlaces ya compartidos no se rompen.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { anadirRedirecciones, avisosDeRedirecciones, emparejar, urlDePagina } from "./redirecciones.js";

test("urlDePagina: la dirección que se comparte de cada archivo generado", () => {
  assert.equal(urlDePagina("decouvrir/environs/index.html"), "/decouvrir/environs/");
  assert.equal(urlDePagina("index.html"), "/");
  assert.equal(urlDePagina("aviso-legal.html"), "/aviso-legal.html");
});

const web = (o: Record<string, string>) => new Map(Object.entries(o));

test("emparejar: una página que desaparece y otra nueva con casi el mismo texto es un cambio de nombre", () => {
  const antes = web({ "index.html": "Inicio", "obras/azul/index.html": "Obra azul óleo sobre lienzo de 2024 en la sala grande", "obras/roja/index.html": "Obra roja acuarela" });
  const despues = web({ "index.html": "Inicio", "obras/azul-2026/index.html": "Obra azul óleo sobre lienzo de 2026 en la sala grande", "contacto/index.html": "Escríbeme" });
  assert.deepEqual(emparejar(antes, despues), [
    { de: "/obras/azul/", a: "/obras/azul-2026/" },
    { de: "/obras/roja/", a: undefined }, // borrada: no hay otra parecida
  ]);
});

test("anadirRedirecciones: escribe «_redirects» (Netlify y Cloudflare) sin repetir líneas", () => {
  const dir = mkdtempSync(join(tmpdir(), "redir-"));
  writeFileSync(join(dir, "_redirects"), "/vieja /nueva 301\n");
  const nuevas = anadirRedirecciones(dir, "_redirects", [{ de: "/vieja", a: "/nueva" }, { de: "/obras/azul/", a: "/obras/azul-2026/" }, { de: "/borrada/", a: undefined }]);
  assert.deepEqual(nuevas, ["/obras/azul/ /obras/azul-2026/ 301"]);
  assert.equal(readFileSync(join(dir, "_redirects"), "utf-8"), "/vieja /nueva 301\n/obras/azul/ /obras/azul-2026/ 301\n");
});

test("avisosDeRedirecciones: avisa sin frenar y dice si la redirección ya está puesta", () => {
  const pares = [{ de: "/obras/azul/", a: "/obras/azul-2026/" }, { de: "/obras/roja/", a: undefined }];
  const [cambio, borrada] = avisosDeRedirecciones(pares, true);
  assert.equal(cambio.grave, false);
  assert.match(cambio.que, /ahora está en «\/obras\/azul-2026\/»/);
  assert.match(cambio.hacer, /ya se ha añadido/);
  assert.match(borrada.que, /ya no existe/);
  assert.match(avisosDeRedirecciones(pares, false)[0].hacer, /\/obras\/azul\/ \/obras\/azul-2026\/ 301/);
});

test("anadirRedirecciones: en GitHub Pages (sin «_redirects») deja una página que lleva a la nueva", () => {
  const dir = mkdtempSync(join(tmpdir(), "redir-gh-"));
  const nuevas = anadirRedirecciones(dir, "public/", [{ de: "/decouvrir/environs/", a: "/decouvrir/alentours/" }, { de: "/aviso.html", a: "/legal/" }]);
  assert.deepEqual(nuevas, ["public/decouvrir/environs/index.html", "public/aviso.html"]);
  const html = readFileSync(join(dir, "public/decouvrir/environs/index.html"), "utf-8");
  // enlace relativo: funciona aunque la web esté en una subcarpeta (GitHub Pages de proyecto)
  assert.match(html, /<meta http-equiv="refresh" content="0; url=..\/alentours\/">/);
  assert.match(readFileSync(join(dir, "public/aviso.html"), "utf-8"), /url=legal\/"/);
});
