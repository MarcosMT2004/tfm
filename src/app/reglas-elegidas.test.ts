// Pruebas de «elegir las reglas una a una» (idea 5 de la ronda 4).
import { test } from "node:test";
import assert from "node:assert/strict";
import { aplicarElegidas, reglaPuesta } from "./reglas-elegidas.js";
import type { Regla } from "../cliente-torpe/reglas.js";

const PANEL = `content:
  - name: inicio
    type: file
    path: datos/inicio.json
    fields:
      - name: titulo
        type: string
      - name: foto
        type: image
`;
const regla = (o: Partial<Regla>): Regla => ({ campo: "inicio.titulo", defRuta: { entrada: 0, nombres: ["titulo"] }, clave: "maxlength", valor: 40, porque: "se sale", origen: "prueba", ...o }) as Regla;

test("reglaPuesta: una regla que ya está en el panel de la web cuenta como puesta; si no, no", () => {
  const conRegla = PANEL.replace("        type: string\n", "        type: string\n        options:\n          maxlength: 40\n");
  assert.equal(reglaPuesta(PANEL, regla({})), false);
  assert.equal(reglaPuesta(conRegla, regla({})), true);
  // un límite más estricto que el propuesto también vale
  assert.equal(reglaPuesta(conRegla, regla({ valor: 60 })), true);
  assert.equal(reglaPuesta(conRegla, regla({ valor: 30 })), false);
});

test("reglaPuesta: un formato (pattern) está puesto si el del panel lo incluye", () => {
  const p = regla({ clave: "pattern", valor: "^(?![\\s\\S]*\\S{32})[\\s\\S]*$", mensaje: "Sin palabras largas" });
  const conPattern = PANEL.replace("        type: string\n", "        type: string\n        pattern:\n          regex: '^(?![\\s\\S]*\\S{32})[\\s\\S]*$'\n          message: x\n");
  assert.equal(reglaPuesta(PANEL, p), false);
  assert.equal(reglaPuesta(conPattern, p), true);
});

test("aplicarElegidas: se ponen solo las elegidas, y se busca la sección por su nombre aunque el panel haya cambiado de orden", () => {
  const reordenado = `content:\n  - name: otra\n    type: file\n    path: datos/otra.json\n    fields: []\n${PANEL.replace("content:\n", "")}`;
  const t = aplicarElegidas(reordenado, [regla({}), regla({ campo: "inicio.foto", defRuta: { entrada: 0, nombres: ["foto"] }, clave: "maxsize", valor: "20MB" })], [0]);
  assert.match(t, /maxlength: 40/);
  assert.doesNotMatch(t, /maxsize/);
  assert.doesNotMatch(t.split("name: otra")[1].split("name: inicio")[0], /maxlength/);
});
