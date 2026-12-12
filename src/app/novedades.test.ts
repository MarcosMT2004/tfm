// Mejora 7 (12-12): la app mira GitHub sola y avisa en la pestaña si hay algo nuevo o frenado.
import { test } from "node:test";
import assert from "node:assert/strict";
import { novedades } from "./estado.js";
import type { EstadoWeb } from "./estado.js";

const paso = (id: number, estado: string) => ({ id, rama: "contenido", estado, fecha: "2026-12-12T00:00:00Z" }) as any;
const web = (id: string, pasos: any[]) => ({ web: { id }, pasos }) as unknown as EstadoWeb;

test("novedades: cuenta los cambios frenados sin arreglar y da una firma que cambia con cualquier cambio nuevo", () => {
  const antes = novedades([web("a", [paso(1, "publicado")]), web("b", [paso(5, "frenado")])]);
  assert.equal(antes.frenados, 1);
  const igual = novedades([web("a", [paso(1, "publicado")]), web("b", [paso(5, "frenado")])]);
  assert.equal(igual.firma, antes.firma);
  const despues = novedades([web("a", [paso(2, "en-curso"), paso(1, "publicado")]), web("b", [paso(6, "publicado"), paso(5, "frenado")])]);
  assert.equal(despues.frenados, 0, "el frenado se arregló con el cambio siguiente");
  assert.notEqual(despues.firma, antes.firma);
});
