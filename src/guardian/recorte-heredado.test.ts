import { test } from "node:test";
import assert from "node:assert/strict";
import { sinRecorteDeAntes } from "./recorte-heredado.js";

const p = (foto: string, pct: number) => ({ tipo: "foto-recortada", firma: `foto-recortada: ${foto}`, detalle: `/img/${foto} · se corta el ${pct} % de la foto · index.html` });

test("si la foto que había en ese hueco ya se recortaba igual, la nueva no se avisa", () => {
  const cambios = [{ antes: "/img/vieja.jpg", despues: "/img/nueva.jpg" }];
  assert.deepEqual(sinRecorteDeAntes([p("nueva.jpg", 60)], [p("vieja.jpg", 60)], cambios), []);
  assert.equal(sinRecorteDeAntes([p("nueva.jpg", 75)], [p("vieja.jpg", 60)], cambios).length, 1, "se recorta más que antes");
  assert.equal(sinRecorteDeAntes([p("nueva.jpg", 60)], [], cambios).length, 1, "la de antes se veía entera");
});

test("recorte de antes: también si la web cambia el nombre de las fotos al generarse (Astro, webs nuevas del 22-12)", () => {
  const recorte = (foto: string, pct: number) => ({ tipo: "foto-recortada", detalle: `/_astro/${foto} · se corta el ${pct} % de la foto · index.html` });
  const cambios = [{ antes: "/src/assets/portada.jpg", despues: "/src/assets/nueva-foto.jpg" }];
  assert.deepEqual(sinRecorteDeAntes([recorte("nueva-foto.BFWs7td8_1SDPW8.webp", 55)], [recorte("portada.C3xA91_Z2k.webp", 55)], cambios), []);
  assert.equal(sinRecorteDeAntes([recorte("nueva-foto.BFWs7td8_1SDPW8.webp", 80)], [recorte("portada.C3xA91_Z2k.webp", 55)], cambios).length, 1);
});

test("recorte de una foto que el cliente no ha puesto (un carrusel que cambia solo): no se avisa", () => {
  const cambios = [{ antes: "Hola", despues: "Hola a todos. ![Patio](/img/mi%20patio.jpg)" }];
  assert.deepEqual(sinRecorteDeAntes([p("fondo_2.jpg", 51)], [], cambios), [], "carrusel de neofaithcollective, 23-12");
  assert.equal(sinRecorteDeAntes([p("mi patio.jpg", 51)], [], cambios).length, 1, "la foto puesta dentro del texto sí");
  assert.equal(sinRecorteDeAntes([p("mi%20patio.jpg", 51)], [], [{ antes: null, despues: { fotos: ["/img/mi patio.jpg"] } }]).length, 1, "y la de una lista");
  assert.equal(sinRecorteDeAntes([p("fondo_2.jpg", 51)], [], []).length, 1, "sin saber qué ha cambiado, se avisa");
});
