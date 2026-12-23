import { test } from "node:test";
import assert from "node:assert/strict";
import { loQueHaHecho } from "./paginas/webs.js";

test("loQueHaHecho: cuenta lo publicado solo y lo frenado en 30 días; lo que esperó el visto bueno no fue solo", () => {
  const ahora = Date.parse("2026-12-24T00:00:00Z");
  const p = (id: number, dias: number, estado: string) => ({ id, rama: "contenido", estado, fecha: new Date(ahora - dias * 864e5).toISOString() });
  // del más nuevo al más viejo, como llegan de GitHub
  const e = { pasos: [p(6, 1, "publicado"), p(5, 2, "esperando"), p(4, 3, "publicado-con-avisos"), p(3, 4, "frenado"), p(2, 5, "publicado"), p(1, 40, "publicado")] };
  assert.deepEqual(loQueHaHecho([e] as any, ahora), { solos: 2, frenados: 1, todos: 5 });
});
