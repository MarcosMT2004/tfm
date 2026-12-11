// Pruebas de la idea 9 de la tercera ronda (npm test): capturas antes y después en el aviso.
import { test } from "node:test";
import assert from "node:assert/strict";
import { elegirPagina } from "./capturas.js";

const antes = new Map([["index.html", "Inicio Hola"], ["noticias/fiesta/index.html", "Fiesta del pueblo el sábado"], ["contacto/index.html", "Teléfono"]]);

test("elegirPagina: la página donde sale el texto nuevo; si no sale, donde salía el viejo", () => {
  const despues = new Map([["index.html", "Inicio Hola"], ["noticias/fiesta/index.html", "Gran fiesta del pueblo el sábado"], ["contacto/index.html", "Teléfono"]]);
  assert.equal(elegirPagina(antes, despues, [{ antes: "Fiesta del pueblo", despues: "Gran fiesta del pueblo" }]), "noticias/fiesta/index.html");
  const sinEla = new Map([["index.html", "Inicio Hola"], ["contacto/index.html", "Teléfono"]]);
  assert.equal(elegirPagina(antes, sinEla, [{ antes: "Fiesta del pueblo", despues: "Otra cosa distinta" }]), "noticias/fiesta/index.html");
});

test("elegirPagina: la portada si no se encuentra nada; la portada gana si el texto sale en varias", () => {
  assert.equal(elegirPagina(antes, antes, [{ antes: 1, despues: 2 }]), "index.html");
  const dos = new Map([["index.html", "Inicio Teléfono 600"], ["contacto/index.html", "Teléfono 600"]]);
  assert.equal(elegirPagina(dos, dos, [{ antes: "Teléfono 500", despues: "Teléfono 600" }]), "index.html");
});

test("irAlTexto: baja hasta donde está el texto cambiado (no se queda en la foto de portada)", async () => {
  const { chromium } = await import("playwright");
  const { irAlTexto } = await import("./capturas.js");
  const navegador = await chromium.launch();
  try {
    const page = await navegador.newPage({ viewport: { width: 390, height: 844 } });
    await page.setContent(`<div style="height:2000px">portada</div><h2>Superextraordinariamentebonito</h2><div style="height:2000px"></div>`);
    assert.equal(await irAlTexto(page, "Superextraordinariamentebonito"), true);
    const y = await page.evaluate(() => document.querySelector("h2")!.getBoundingClientRect().top);
    assert.ok(y >= 0 && y < 844, `el texto debería verse en la pantalla (está a ${y} px)`);
    assert.equal(await irAlTexto(page, "un texto que no está"), false);
  } finally {
    await navegador.close();
  }
});
