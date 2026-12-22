// Código pegado a medias que se traga el resto de la página (ronda 11; lo encontró la demostración).
import { test } from "node:test";
import assert from "node:assert/strict";
import { avisosDeComido } from "./comido.js";

const pagina = (entrada: string, resto = "<h2>Hoy</h2><p>Gazpacho manchego</p><p>Pisto con huevo</p><p>Flan de la abuela</p>") => new Map([["index.html", `<html><body><h1>Casa Olmo</h1><p>${entrada}</p>${resto}</body></html>`]]);
const TEXTOS = ["Casa Olmo", "Gazpacho manchego", "Pisto con huevo", "Flan de la abuela"].map((t, i) => ({ etiqueta: `campo ${i}`, valor: t }));
const cambio = (despues: string) => [{ etiqueta: "Portada › Presentación", antes: "Hola a todos", despues }];

test("un «<!--» sin cerrar se traga la carta: se frena y se dice dónde está", async () => {
  const malo = "Nuevo horario <!-- pegado de Word";
  const a = await avisosDeComido({ cambios: cambio(malo), textos: TEXTOS, antes: pagina("Hola a todos"), despues: pagina(malo) });
  assert.equal(a.length, 1);
  assert.equal(a[0].grave, true);
  assert.equal(a[0].donde, "Portada › Presentación");
  assert.match(a[0].que, /otros 3 textos/);
});

test("también con otras etiquetas que se comen lo que viene detrás", async () => {
  for (const malo of ["Hola <style> a todos", "Hola <textarea hidden> a todos", "Hola <script> a todos"]) assert.equal((await avisosDeComido({ cambios: cambio(malo), textos: TEXTOS, antes: pagina("Hola a todos"), despues: pagina(malo) })).length, 1, malo);
});

test("código pegado que no se come nada no frena", async () => {
  const bueno = "Hola <b>a todos</b>";
  assert.deepEqual(await avisosDeComido({ cambios: cambio(bueno), textos: TEXTOS, antes: pagina("Hola a todos"), despues: pagina(bueno) }), []);
});

test("sin código pegado no se mira: una portada que enseña solo lo último puede perder textos", async () => {
  assert.deepEqual(await avisosDeComido({ cambios: cambio("Otra cosa"), textos: TEXTOS, antes: pagina("Hola a todos"), despues: pagina("Otra cosa", "") }), []);
});
