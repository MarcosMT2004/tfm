import { test } from "node:test";
import assert from "node:assert/strict";
import { contarHerramientas, novedades, type Fila } from "./comparativa-cuentas.js";

const fila = (malo: boolean, avisan: string[]): Fila => ({ web: "w", caso: "c", malo, generar: false, enlaces: false, html: false, capturas: false, guardian: false, frenado: false, motivo: [], ...Object.fromEntries(avisan.map((a) => [a, true])) });

test("solo cuenta lo nuevo, también si algo que ya fallaba falla más veces", () => {
  assert.deepEqual(novedades(["a", "b"], ["b", "a"]), []);
  assert.deepEqual(novedades(["a"], ["a", "a", "c"]), ["a", "c"]);
});

test("por herramienta: cuántos fallos ve y cuántas veces molesta sin motivo", () => {
  const h = contarHerramientas([fila(true, ["guardian", "capturas"]), fila(true, ["guardian"]), fila(false, ["capturas"])]);
  const g = h.find((x) => x.id === "guardian")!, c = h.find((x) => x.id === "capturas")!;
  assert.deepEqual([g.ve, g.malos, g.molesta, g.normales], [2, 2, 0, 1]);
  assert.deepEqual([c.ve, c.molesta], [1, 1]);
});
