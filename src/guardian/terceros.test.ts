// Pruebas de la idea 2 de la tercera ronda (npm test): terceros que entran con lo que pega el cliente.
import { test } from "node:test";
import assert from "node:assert/strict";
import { sitiosDeFuera, avisosDeTerceros } from "./terceros.js";

test("sitiosDeFuera: lee iframes, scripts, hojas de estilo, fotos y vídeos de otros dominios", () => {
  const html = `
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter">
    <script src="/js/propio.js"></script>
    <iframe src="https://www.youtube.com/embed/abc"></iframe>
    <img src="//cdn.ejemplo.net/a.jpg"> <a href="https://instagram.com/x">enlace normal</a>`;
  assert.deepEqual(sitiosDeFuera(html), ["cdn.ejemplo.net", "fonts.googleapis.com", "www.youtube.com"]);
});

test("avisos: un vídeo de YouTube nuevo avisa (sin frenar), dice en qué campo y propone youtube-nocookie", () => {
  const avisos = avisosDeTerceros({
    antes: ["<p>hola</p>"],
    despues: ['<p>hola</p><iframe src="https://www.youtube.com/embed/abc"></iframe>'],
    cambios: [{ etiqueta: "Noticias › Texto", despues: '<iframe src="https://www.youtube.com/embed/abc"></iframe>' }],
  });
  assert.equal(avisos.length, 1);
  assert.equal(avisos[0].grave, false);
  assert.equal(avisos[0].donde, "Noticias › Texto");
  assert.match(avisos[0].que, /YouTube/);
  assert.match(avisos[0].hacer, /youtube-nocookie/);
});

test("avisos: lo que ya cargaba la web antes no cuenta, y youtube-nocookie no avisa", () => {
  const ya = '<iframe src="https://www.youtube.com/embed/abc"></iframe>';
  assert.deepEqual(avisosDeTerceros({ antes: [ya], despues: [ya + ya], cambios: [] }), []);
  assert.deepEqual(avisosDeTerceros({ antes: [""], despues: ['<iframe src="https://www.youtube-nocookie.com/embed/abc"></iframe>'], cambios: [] }), []);
});

test("avisos: un sitio desconocido también avisa, sin campo concreto si no se sabe de dónde viene", () => {
  const avisos = avisosDeTerceros({ antes: [""], despues: ['<script src="https://widgets.raro.io/w.js"></script>'], cambios: [] });
  assert.equal(avisos.length, 1);
  assert.equal(avisos[0].general, true);
  assert.match(avisos[0].que, /widgets\.raro\.io/);
});

test("sitiosDeFuera: también con el HTML comprimido, sin comillas en las direcciones (<iframe src=https://…>)", () => {
  assert.deepEqual(sitiosDeFuera("<p>Mira:<iframe width=560 src=https://www.youtube.com/embed/abc allowfullscreen></iframe>"), ["www.youtube.com"]);
});

test("sitiosDeFuera: una hoja de estilos de fuera sin comillas (<link rel=stylesheet href=…>) también cuenta", () => {
  assert.deepEqual(sitiosDeFuera("<link rel=stylesheet href=https://fonts.googleapis.com/css2?family=Inter><link rel=canonical href=https://ejemplo.org/>"), ["fonts.googleapis.com"]);
});

test("sitiosDeFuera: «//assets/foto.jpg» es una barra de más, no otra web (webs nuevas del 23-12)", () => {
  assert.deepEqual(sitiosDeFuera('<img src="//assets/foto.jpg"><img src="//cdn.ejemplo.net/a.jpg">'), ["cdn.ejemplo.net"]);
});
