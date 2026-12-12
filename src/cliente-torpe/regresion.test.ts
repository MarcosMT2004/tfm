// Pruebas de «repasar tus propios cambios» (idea 3 de la ronda 4): comparar dos pasadas del Cliente Torpe.
import { test } from "node:test";
import assert from "node:assert/strict";
import { compararPasadas, fraseComparacion } from "./regresion.js";
import type { Resumen } from "./informe.js";

const pasada = (causas: Partial<Resumen["causas"][number]>[], campos = 10): Resumen => ({
  version: 1, web: "W", copia: "c", fecha: "2026-12-12", campos, probados: 100, realistas: 80, rompen: 0, rompenRealistas: 0, minutos: 1,
  causas: causas.map((c) => ({ tipoCampo: "string", cambio: "correo-largo", rotura: "se-sale", realista: true, campos: [], camposRealistas: [], ejemplo: "", detalle: "", ...c })),
});

test("compararPasadas: un campo que antes aguantaba y ahora se rompe es nuevo; uno que ya no se rompe, arreglado", () => {
  const antes = pasada([{ campos: ["inicio.titulo", "inicio.lugar"], camposRealistas: ["inicio.titulo", "inicio.lugar"] }]);
  const despues = pasada([{ campos: ["inicio.titulo", "inicio.email"], camposRealistas: ["inicio.titulo", "inicio.email"] }]);
  const c = compararPasadas(antes, despues);
  assert.deepEqual(c.nuevos.map((x) => x.campo), ["inicio.email"]);
  assert.deepEqual(c.arreglados.map((x) => x.campo), ["inicio.lugar"]);
  assert.equal(c.siguen, 1);
  assert.equal(c.nuevos[0].rotura, "se-sale");
});

test("compararPasadas: cuenta lo que rompe por el código aunque el panel nuevo ya no deje guardarlo", () => {
  // con el panel nuevo el cambio deja de ser «realista», pero la web sigue rompiéndose con él
  const antes = pasada([{ campos: ["a"], camposRealistas: ["a"] }]);
  const despues = pasada([{ campos: ["a"], camposRealistas: [], realista: false }]);
  const c = compararPasadas(antes, despues);
  assert.equal(c.nuevos.length, 0);
  assert.equal(c.arreglados.length, 0);
  assert.equal(c.ahoraLoImpideElPanel.length, 1);
});

test("compararPasadas: un campo que ya no existe en la versión nueva no cuenta como arreglado", () => {
  const antes = pasada([{ campos: ["viejo.titulo"], camposRealistas: ["viejo.titulo"] }]);
  const despues = pasada([]);
  const c = compararPasadas(antes, despues, new Set(["otro.campo"]));
  assert.equal(c.arreglados.length, 0);
  assert.equal(c.quitados.length, 1);
});

test("compararPasadas: avisa si las dos pasadas no probaron los mismos cambios raros (otra versión del Cliente Torpe)", () => {
  const a = pasada([]);
  assert.equal(compararPasadas(a, { ...a, probados: 100 }).mismasPruebas, true);
  assert.equal(compararPasadas(a, { ...a, probados: 120 }).mismasPruebas, false);
});

test("compararPasadas: si la versión nueva ya se rompe sin que el cliente toque nada, es lo primero que se dice", () => {
  const a = pasada([]);
  const rota = { tipo: "se-sale", firma: "se-sale: index.html en movil (p)", detalle: "2365px fuera", arreglo: "lo provoca «p { white-space: nowrap }»" };
  const c = compararPasadas(a, a, undefined, { antes: [], despues: [rota] });
  assert.equal(c.rotasSinTocar.length, 1);
  assert.match(fraseComparacion(c), /sin que el cliente toque nada/);
  // si ya estaba rota antes, no es culpa del cambio
  assert.equal(compararPasadas(a, a, undefined, { antes: [rota], despues: [rota] }).rotasSinTocar.length, 0);
});
