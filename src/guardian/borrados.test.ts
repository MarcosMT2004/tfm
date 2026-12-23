// Pruebas de la idea 6 de la tercera ronda (npm test): borrados sin querer y contenido perdido al guardar.
import { test } from "node:test";
import assert from "node:assert/strict";
import { piezas, avisosDeBorrados } from "./borrados.js";

const largo = "Texto de la página con bastante contenido. ".repeat(10); // 430 letras

test("piezas: cuenta vídeos incrustados, fotos y enlaces de un texto (Markdown o HTML)", () => {
  const t = 'Hola ![foto](a.jpg) y [web](https://x.es) <iframe src="https://youtube-nocookie.com/embed/1"></iframe> <img src="b.png">';
  assert.deepEqual(piezas(t), { videos: 1, fotos: 2, enlaces: 1 });
});

test("avisos: si un texto largo pierde más de la mitad, pregunta (sin frenar)", () => {
  const a = avisosDeBorrados([{ etiqueta: "Página › Texto", antes: largo, despues: "Texto corto." }]);
  assert.equal(a.length, 1);
  assert.equal(a[0].grave, false);
  assert.match(a[0].que, /97 %/);
});

test("avisos: si desaparece un vídeo o una foto del texto, lo dice", () => {
  const antes = `${largo}<iframe src="https://www.youtube-nocookie.com/embed/1"></iframe>`;
  const a = avisosDeBorrados([{ etiqueta: "Noticias › Texto", antes, despues: largo + " y una frase más." }]);
  assert.equal(a.length, 1);
  assert.match(a[0].que, /1 vídeo/);
});

test("avisos: recortar un poco, reescribir o textos cortos no avisan", () => {
  assert.deepEqual(avisosDeBorrados([{ etiqueta: "x", antes: largo, despues: largo.slice(0, 300) }]), []);
  assert.deepEqual(avisosDeBorrados([{ etiqueta: "x", antes: "Horario de verano", despues: "Cerrado" }]), []);
  assert.deepEqual(avisosDeBorrados([{ etiqueta: "x", antes: undefined, despues: "nuevo" }]), []);
});

test("avisos: un párrafo corto que se queda en una letra o dos también se pregunta", () => {
  const frase = "Comemos como en casa desde 1987. Todo se hace por la mañana.";
  assert.match(avisosDeBorrados([{ etiqueta: "x", antes: frase, despues: "a" }])[0].que, /se ha quedado en «a»/);
  assert.deepEqual(avisosDeBorrados([{ etiqueta: "x", antes: frase, despues: "Cerrado por obras" }]), []);
  assert.deepEqual(avisosDeBorrados([{ etiqueta: "x", antes: "Sí", despues: "No" }]), []);
});

// webs nuevas, segunda ronda (23-12)
test("quitar un elemento de una lista no es borrar un texto, y los que suben un puesto tampoco", () => {
  assert.deepEqual(avisosDeBorrados([{ etiqueta: "Opiniones (nº 5) › Texto", antes: largo, despues: undefined, quitado: true }]), []);
  const otro = "Otra opinión distinta. ".repeat(3);
  assert.deepEqual(avisosDeBorrados([{ etiqueta: "nº 1", antes: largo, despues: otro }, { etiqueta: "nº 2", antes: otro, despues: largo }]), []);
});

test("un título que se queda en un punto", () => {
  assert.match(avisosDeBorrados([{ etiqueta: "Título", antes: "La tasca", despues: "." }])[0].que, /«\.»/);
  assert.deepEqual(avisosDeBorrados([{ etiqueta: "Título", antes: "La tasca", despues: "🎄" }]), []);
  assert.deepEqual(avisosDeBorrados([{ etiqueta: "Precio", antes: "12", despues: "-" }]), []);
});
