// Pruebas de la idea 4 (npm test): índice de fragilidad de una web frente al cliente.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fragilidad, textoFragilidad } from "./fragilidad.js";

const causa = (rotura: string, camposRealistas: string[]) => ({ tipoCampo: "string", cambio: "x", rotura, realista: true, campos: camposRealistas, camposRealistas, ejemplo: "", detalle: "" });

test("fragilidad: de cada 100 campos del panel, cuántos se rompen con un cambio que el panel deja guardar", () => {
  const r = fragilidad({ campos: 40, causas: [causa("se-sale", ["a", "b", "c"]), causa("ejecuta-codigo", ["c", "d"])] } as any);
  assert.deepEqual(r, { indice: 10, camposSensibles: 4, campos: 40, porRotura: { "se-sale": 3, "ejecuta-codigo": 2 } });
});

test("fragilidad: lo que la web frena sola no cuenta (no se publica roto) ni lo que el panel no deja guardar", () => {
  const noRealista = { ...causa("se-sale", []), realista: false, campos: ["z"] };
  assert.equal(fragilidad({ campos: 10, causas: [causa("frenado", ["a"]), noRealista] } as any).indice, 0);
});

test("textoFragilidad: la frase de la app, con lo que baja con el panel propuesto", () => {
  const antes = { campos: 40, causas: [causa("se-sale", ["a", "b", "c", "d"])] } as any;
  assert.equal(textoFragilidad(antes), "Fragilidad 10 de 100");
  assert.equal(textoFragilidad(antes, { campos: 40, causas: [] } as any), "Fragilidad 10 de 100 (0 con el panel propuesto)");
});
