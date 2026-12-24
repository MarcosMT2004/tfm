// 24-12: añadir varias webs de una vez, en fila.
import { test } from "node:test";
import assert from "node:assert/strict";
import { crearFila } from "./en-fila.js";

function fila(falla: string[] = [], noEmpieza: string[] = []) {
  const hechas: string[] = [];
  let seguir = () => {};
  const f = crearFila<{ origen: string }, string>(
    ({ origen }) => {
      if (falla.includes(origen)) throw new Error("EBUSY");
      if (noEmpieza.includes(origen)) return undefined;
      hechas.push(origen);
      return origen;
    },
    (_t, s) => void (seguir = s),
  );
  return { f, hechas, acaba: () => seguir() };
}
const de = (...o: string[]) => o.map((origen) => ({ origen }));

test("de una en una, y al acabar una empieza la siguiente", () => {
  const { f, hechas, acaba } = fila();
  assert.equal(f.poner(de("a", "b")), "a");
  assert.deepEqual(hechas, ["a"]);
  acaba();
  assert.deepEqual(hechas, ["a", "b"]);
  acaba();
  assert.equal(f.poner(de("c")), "c", "vacía, vuelve a empezar");
});

test("pulsar dos veces no las repite", () => {
  const { f } = fila();
  f.poner(de("yo/a", "yo/b"));
  assert.equal(f.poner(de("Yo/A", "yo/b", "yo/c")), "yo/a");
  assert.deepEqual(f.esperan.map((x) => x.origen), ["yo/b", "yo/c"]);
});

test("si una no se puede empezar o falla, siguen las demás y la app no se cierra", () => {
  const { f, hechas, acaba } = fila(["b"], ["c"]);
  f.poner(de("a", "b", "c", "d"));
  acaba();
  assert.deepEqual(hechas, ["a", "d"]);
});
