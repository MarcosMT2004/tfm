// Idea 8 (ronda 3): cuando algo se sale de la pantalla, ¿qué regla del CSS tiene la culpa y qué línea lo arregla?
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import { mirarEnNavegador, servir } from "./detector.js";

async function probar(css: string, html: string) {
  const d = mkdtempSync(join(tmpdir(), "web-css-"));
  writeFileSync(join(d, "estilo.css"), css);
  writeFileSync(join(d, "index.html"), `<link rel="stylesheet" href="estilo.css"><body style="margin:0">${html}</body>`);
  const { server, url } = await servir(d);
  // el servidor se cierra pase lo que pase: si se quedara abierto, la prueba no terminaría nunca
  let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
  try {
    browser = await chromium.launch();
    return (await mirarEnNavegador(browser, url, ["index.html"])).filter((p) => p.tipo === "se-sale");
  } finally {
    await browser?.close();
    server.close();
  }
}

test("un título con «white-space: nowrap»: señala esa regla y propone volver a «normal»", async () => {
  const ps = await probar(".titulo { white-space: nowrap; font-size: 40px }", `<h1 class="titulo">Un título larguísimo que el cliente ha escrito sin pensar en el móvil para nada</h1>`);
  assert.ok(ps.length, "debería salirse");
  assert.match(ps[0].arreglo ?? "", /\.titulo/);
  assert.match(ps[0].arreglo ?? "", /white-space: normal/);
  assert.match(ps[0].arreglo ?? "", /estilo\.css/);
});

test("una palabra sin espacios: no hay regla culpable, falta una; propone «overflow-wrap: anywhere» en el elemento", async () => {
  const ps = await probar(".correo { font-size: 20px }", `<p class="correo">contacto.reservas.temporada.verano@unaempresaconnombrelarguisimo.com</p>`);
  assert.ok(ps.length, "debería salirse");
  assert.match(ps[0].arreglo ?? "", /p\.correo/);
  assert.match(ps[0].arreglo ?? "", /overflow-wrap: anywhere/);
});

test("un texto cortado a propósito con «…» dentro de su caja no cuenta como que se sale", async () => {
  const ps = await probar(".corto { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 30px }", `<p class="corto">Un texto larguísimo que se corta con puntos suspensivos y no pasa nada</p>`);
  assert.equal(ps.length, 0);
});

test("si el elemento no tiene clase, se nombra con su padre para poder encontrarlo en el CSS", async () => {
  const ps = await probar(".titulo { font-size: 30px }", `<h2 class="titulo">Hola <em>Superextraordinariamentebonitoylargo</em></h2>`);
  assert.ok(ps.length, "debería salirse");
  assert.match(ps[0].arreglo ?? "", /h2\.titulo em/);
});
