// Pruebas de las cifras de uso real y del botón «esto no era un fallo» (idea 7 de la ronda 4).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { leerMarcas, marcar, usoReal } from "./uso-real.js";

const paso = (id: number, estado: string, avisos: { grave: boolean; que: string }[] = []) => ({ id, estado, segundos: 60, resultado: { avisos: avisos.map((a) => ({ ...a, donde: "x", hacer: "y" })) } }) as any;

test("usoReal: cuenta cambios, frenados, avisos y, con lo que marca Marcos, cuántas alarmas eran de verdad", () => {
  const pasos = [
    { web: "a", paso: paso(1, "frenado", [{ grave: true, que: "se sale" }]) },
    { web: "a", paso: paso(2, "publicado-con-avisos", [{ grave: false, que: "palabra larga" }]) },
    { web: "b", paso: paso(3, "publicado") },
    { web: "b", paso: paso(4, "frenado", [{ grave: true, que: "foto que no existe" }]) },
  ];
  const u = usoReal(pasos, [{ web: "a", paso: 1, acierto: true }, { web: "a", paso: 2, acierto: false }]);
  assert.equal(u.cambios, 4);
  assert.equal(u.frenados, 2);
  assert.equal(u.conAvisos, 1);
  assert.equal(u.marcados, 2);
  assert.equal(u.falsasAlarmas, 1);
  assert.equal(u.sinMarcar, 1, "el frenado de b todavía no lo ha mirado nadie");
  assert.equal(u.precision, 50);
});

test("marcar: la última marca de un cambio es la que vale (se puede cambiar de opinión)", () => {
  const f = join(mkdtempSync(join(tmpdir(), "marcas-")), "veredictos.jsonl");
  marcar({ web: "a", paso: 1, acierto: false }, f);
  marcar({ web: "a", paso: 1, acierto: true }, f);
  assert.deepEqual(leerMarcas(f).map((m) => m.acierto), [true]);
});
