// Pruebas de la mejora 7 de la segunda tanda (2026-12-16): el semáforo de todas las webs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { semaforo } from "./semaforo.js";
import type { Vigilancia } from "../vigilar/vigilar.js";

const web = (tono: "bien" | "mal" | "aviso" | "neutro" | "acento", frase: string, url = "https://panaderia.example/") => ({ web: { id: "p", nombre: "Panadería", tipo: "cliente" as const, url }, tono, frase });
const vig = (avisos: Vigilancia["avisos"], url = "https://panaderia.example/"): Vigilancia => ({ nombre: "Panadería", url, paginas: 4, avisos, segundos: 2 });

test("semaforo: rojo si la web publicada falla, aunque el Guardián esté bien", () => {
  const s = semaforo(web("bien", "Guardián activo"), [vig([{ grave: true, que: "la portada no responde (error 503): nadie puede ver la web" }])]);
  assert.equal(s.luz, "rojo");
  assert.match(s.porque, /La web publicada: la portada no responde/);
});

test("semaforo: rojo si hay un cambio frenado; amarillo con avisos; verde si todo va bien", () => {
  assert.equal(semaforo(web("mal", "Cambio frenado hace 2 horas"), []).luz, "rojo");
  assert.equal(semaforo(web("aviso", "Publicado con avisos"), []).luz, "amarillo");
  const verde = semaforo(web("bien", "Guardián activo"), [vig([])]);
  assert.equal(verde.luz, "verde");
  assert.match(verde.porque, /Guardián activo · la web publicada funciona/);
});

test("semaforo: un enlace roto a otra web es amarillo; la vigilancia de otra web no cuenta", () => {
  assert.equal(semaforo(web("bien", "Guardián activo"), [vig([{ grave: false, que: "un enlace a otra web ya no funciona" }])]).luz, "amarillo");
  assert.equal(semaforo(web("bien", "Guardián activo"), [vig([{ grave: true, que: "caída" }], "https://otra.example/")]).luz, "verde");
});

test("semaforo: sin Guardián ni datos, gris", () => {
  assert.equal(semaforo(web("neutro", "Sin Guardián"), []).luz, "gris");
});

test("semaforo (ronda 6): un aviso leve que diste por bueno ya no pone amarillo", () => {
  const leve = [vig([{ grave: false, que: "un enlace a otra web ya no funciona: https://x.example/" }])];
  const amarillo = semaforo(web("bien", "Guardián activo"), leve);
  assert.equal(amarillo.leve, "un enlace a otra web ya no funciona: https://x.example/", "dice qué aviso es, para poder aceptarlo");
  assert.equal(semaforo(web("bien", "Guardián activo"), leve, (q) => q.startsWith("un enlace")).luz, "verde");
  assert.equal(semaforo(web("bien", "Guardián activo"), [vig([{ grave: true, que: "caída" }])], () => true).luz, "rojo", "los graves no se aceptan");
});
