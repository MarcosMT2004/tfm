// Ronda 5, mejora 7: «Error del Guardián» dicho en palabras normales, a partir del paso que falló.
import { test } from "node:test";
import assert from "node:assert/strict";
import { explicarError } from "./error-guardian.js";

test("explicarError: cada paso que puede fallar, en palabras normales y con qué hacer", () => {
  assert.equal(explicarError(["Marcar como fallido si no se publica"], "failure").frenado, true, "es un cambio frenado, no un error");
  assert.match(explicarError(["Instalar"], "failure").que, /instalar/i);
  assert.match(explicarError(["Pasar main a contenido"], "failure").que, /contenido/);
  assert.match(explicarError(["Publicar (pasar el cambio a main)"], "failure").que, /publicar/i);
  assert.match(explicarError([], "timed_out").que, /tard/);
  assert.match(explicarError(["Paso raro"], "failure").que, /«Paso raro»/);
});
