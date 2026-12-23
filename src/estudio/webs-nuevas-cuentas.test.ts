import assert from "node:assert/strict";
import { test } from "node:test";
import type { FilaNueva } from "./webs-nuevas.js";
import { contar } from "./webs-nuevas-cuentas.js";

const f = (o: Partial<FilaNueva>): FilaNueva => ({ web: "a", caso: "x", familia: "nueva", malo: true, panelDeHoy: false, nada: false, reglas: false, guardian: false, frenado: false, avisos: [], segundos: 1, ...o });

test("cuenta qué ve cada parte y cuántas veces avisa sin motivo", () => {
  const c = contar([f({ nada: true, guardian: true }), f({ reglas: true }), f({ guardian: true }), f({}), f({ malo: false, guardian: true }), f({ malo: false })]);
  assert.deepEqual([c.malos, c.normales], [4, 2]);
  assert.deepEqual(c.nada, { vistos: 1, sinMotivo: 0 });
  assert.deepEqual(c.reglas, { vistos: 2, sinMotivo: 0 }); // la que no se genera se ve siempre
  assert.deepEqual(c.guardian, { vistos: 2, sinMotivo: 1 });
  assert.deepEqual(c.ambos, { vistos: 3, sinMotivo: 1 });
});

test("no cuenta lo que el panel de hoy ya impide, ni como «normal» lo que de verdad rompe la web", () => {
  const c = contar([f({ panelDeHoy: true }), f({ malo: false, nada: true, guardian: true })]);
  assert.deepEqual([c.malos, c.normales, c.normalesQueRompen], [0, 0, 1]);
});
