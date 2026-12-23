// Resultados (ronda 19): frenar no es lo mismo que avisar, y las cifras de cabecera son de webs que no se conocían.
import { test } from "node:test";
import assert from "node:assert/strict";
import { bloqueWebsNuevas, leerReservadas, porLoQueHace } from "./paginas/en-webs-nuevas.js";

const fila = (malo: boolean, guardian: boolean, frenado: boolean, extra = {}) => ({ web: "a", caso: "x", familia: "nueva", malo, panelDeHoy: false, nada: false, reglas: false, guardian, frenado, avisos: [], segundos: 1, ...extra }) as any;

test("cada cambio cuenta una vez: frenado, con aviso o sin decir nada", () => {
  const c = porLoQueHace([fila(true, true, true), fila(true, true, false), fila(true, true, false), fila(true, false, false), fila(false, true, false), fila(false, false, false), fila(true, true, true, { panelDeHoy: true })]);
  assert.deepEqual(c.malos, { total: 4, frenados: 1, avisados: 2, callados: 1 }); // lo que el panel ya no deja guardar no cuenta
  assert.deepEqual(c.normales, { total: 2, frenados: 0, avisados: 1, callados: 1 });
});

test("un cambio normal con el que la web ya no se genera no es un aviso sin motivo", () => {
  assert.equal(porLoQueHace([fila(false, true, true, { nada: true })]).normales.total, 0);
});

test("la medida guardada es la que está apuntada en las Evidencias", () => {
  const c = porLoQueHace(leerReservadas()!.filas);
  assert.equal(c.malos.frenados + c.malos.avisados + c.malos.callados, c.malos.total);
  const h = bloqueWebsNuevas(leerReservadas()).toString();
  assert.match(h, new RegExp(`<b>${c.malos.frenados}<\\/b> los frena`));
  assert.match(h, /los frena[^]*y avisa[^]*se le escapan/);
});

test("sin medida no sale el bloque", () => {
  assert.equal(leerReservadas("no-existe"), undefined);
  assert.equal(bloqueWebsNuevas(undefined).toString(), "");
});
