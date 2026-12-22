// Pruebas de «Prueba con usuarios» (ronda 11, función 1).
import { test } from "node:test";
import assert from "node:assert/strict";
import { exitoCon, enMarkdown, intervalo, lecturaSUS, nueva, resumir, siguiente, tareasDe, type Persona } from "./prueba.js";

const persona = (codigo: string, perfil: Persona["perfil"], sus: number[], tareas: Persona["tareas"]): Persona => ({ codigo, perfil, fecha: "2026-12-22T10:00:00Z", sus, tareas, abiertas: [] });

test("los códigos son P1, P2…, el ensayo es P0 y no se guardan nombres", () => {
  const p1 = nueva([], "webs");
  assert.equal(p1.codigo, "P1");
  assert.equal(nueva([p1], "cliente").codigo, "P2");
  assert.equal(nueva([p1], "ensayo").codigo, "P0");
});

test("cada perfil hace sus tareas y se sabe por dónde va", () => {
  assert.deepEqual(tareasDe("cliente").map((t) => t.id), ["T2", "T7"]);
  assert.equal(tareasDe("webs").length, 6);
  const p = nueva([], "cliente");
  assert.equal(siguiente(p), "T2");
  p.tareas.T2 = { segundos: 40, como: "sola" };
  p.tareas.T7 = { como: "saltada" };
  assert.equal(siguiente(p), "sus");
  p.sus = [4, 2, 4, 1, 5, 2, 4, 2, 4, 2];
  assert.equal(siguiente(p), "abiertas");
  p.terminada = true;
  assert.equal(siguiente(p), "fin");
});

test("éxito con pocas personas: intervalo de Wald ajustado (Agresti y Coull)", () => {
  // 5 de 5 no quiere decir «el 100 % de la gente»: con cinco personas, de 51 % a 100 %
  assert.deepEqual(exitoCon(5, 5), { desde: 51, hasta: 100 });
  assert.deepEqual(exitoCon(0, 0), undefined);
});

test("intervalo de la media con la t de Student", () => {
  const i = intervalo([70, 80, 90])!; // media 80, desviación 10, t(2)=4,303 → ±24,8
  assert.equal(Math.round(i.desde), 55);
  assert.equal(i.hasta, 100); // la nota no pasa de 100
  assert.equal(intervalo([80]), undefined);
});

test("la nota se lee con las palabras de Bangor", () => {
  assert.deepEqual([40, 55, 75, 90].map(lecturaSUS), ["Mala", "Aceptable", "Buena", "Excelente"]);
});

test("el resumen no cuenta el ensayo ni las tareas saltadas, y usa la mediana", () => {
  const r = resumir([
    persona("P0", "ensayo", Array(10).fill(3), { T2: { segundos: 1, como: "sola" } }),
    persona("P1", "webs", [4, 2, 4, 1, 5, 2, 4, 2, 4, 2], { T1: { como: "saltada" }, T2: { segundos: 30, como: "sola" } }),
    persona("P2", "cliente", [5, 1, 5, 1, 5, 1, 5, 1, 5, 1], { T2: { segundos: 200, como: "ayuda", nota: "No vio el aviso rojo" } }),
    persona("P3", "webs", [3, 3, 3, 3, 3, 3, 3, 3, 3, 3], { T2: { segundos: 50, como: "sola" } }),
  ]);
  assert.equal(r.personas, 3);
  assert.equal(Math.round(r.sus!.media), 77);
  assert.deepEqual([r.sus!.menor, r.sus!.mayor], [50, 100]);
  const t2 = r.tareas.find((t) => t.id === "T2")!;
  assert.deepEqual([t2.solas, t2.intentos, t2.mediana], [2, 3, 50]);
  assert.equal(r.tareas.find((t) => t.id === "T1")!.intentos, 0);
  assert.deepEqual(r.problemas, [{ tarea: "T2", codigo: "P2", nota: "No vio el aviso rojo" }]);
});

test("se copia al Obsidian en tablas", () => {
  const md = enMarkdown([persona("P1", "webs", [4, 2, 4, 1, 5, 2, 4, 2, 4, 2], { T2: { segundos: 30, como: "ayuda", nota: "dudó | mucho" } })]);
  assert.match(md, /\| P1 \| hace webs \|.*30 s 🟡/);
  assert.match(md, /80/);
  assert.ok(md.includes("dudó \\| mucho"));
});
