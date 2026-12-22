import { test } from "node:test";
import assert from "node:assert/strict";
import { bloqueComparativa } from "./paginas/comparativa.js";

const fila = (caso: string, malo: boolean, mas: object) => ({ web: "demo", caso, malo, generar: false, enlaces: false, html: false, capturas: true, guardian: malo, frenado: false, motivo: [], ...mas });

test("la comparativa dice lo que ve cada una y lo que molesta, y no esconde la primera medida", () => {
  const h = String(bloqueComparativa([fila("foto-que-no-esta", true, { enlaces: true }), fila("texto-borrado", true, { guardianAntes: false }), fila("dato-nuevo", false, {})] as any));
  assert.match(h, /Guardián/);
  assert.match(h, /2 de 2/);
  assert.match(h, /1 de 2/, "el buscador de enlaces");
  assert.match(h, /la primera vez vio 1 de 2/);
  assert.match(h, /elige una foto que ya no está en la web/);
  assert.equal(String(bloqueComparativa([])), "");
});
