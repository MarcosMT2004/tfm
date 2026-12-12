// Pruebas del censo de paneles: cuántos campos de paneles reales de Pages CMS no tienen ningún límite.
import { test } from "node:test";
import assert from "node:assert/strict";
import { censoPanel, juntarCensos } from "./censo-paneles.js";

const PANEL = `
media: img
content:
  - name: inicio
    type: file
    path: datos/inicio.json
    fields:
      - { name: titulo, type: string, required: true }
      - { name: lema, type: string, options: { maxlength: 60 } }
      - { name: texto, type: text }
      - { name: foto, type: image }
      - { name: cartel, type: image, options: { maxsize: 2MB } }
      - { name: precio, type: number, options: { min: 0 } }
      - { name: tipo, type: select, options: { values: [a, b] } }
      - name: obras
        type: object
        list: { max: 12 }
        fields:
          - { name: nombre, type: string, pattern: '^.{1,40}$' }
          - { name: nota, type: rich-text }
`;

test("censoPanel: cuenta por tipo los campos y cuántos tienen límite (largo, tamaño, mínimo/máximo, cuántos)", () => {
  const c = censoPanel(PANEL);
  assert.deepEqual(c.porTipo.texto, { campos: 5, conLimite: 2 }); // titulo, lema, texto, nombre, nota → lema y nombre
  assert.deepEqual(c.porTipo.foto, { campos: 2, conLimite: 1 });
  assert.deepEqual(c.porTipo.numero, { campos: 1, conLimite: 1 });
  assert.deepEqual(c.porTipo.lista, { campos: 1, conLimite: 1 });
  assert.equal(c.campos, 9); // sin contar el bloque «obras» como campo, sí sus campos de dentro… y la lista aparte
  assert.equal(c.obligatorios, 1);
});

test("censoPanel: un panel roto o vacío no rompe el censo", () => {
  assert.equal(censoPanel("::: no es yaml").campos, 0);
  assert.equal(censoPanel("").campos, 0);
});

test("juntarCensos: porcentaje de campos sin límite y de paneles sin ningún límite", () => {
  const t = juntarCensos([censoPanel(PANEL), censoPanel("content:\n  - name: a\n    type: file\n    fields:\n      - { name: t, type: string }\n")]);
  assert.equal(t.paneles, 2);
  assert.equal(t.panelesSinNingunLimite, 1);
  assert.deepEqual(t.porTipo.texto, { campos: 6, conLimite: 2, sinLimitePct: 67 });
});

test("censoPanel y juntarCensos: cuántos paneles conservan al guardar los datos que no muestran (settings.content.merge)", () => {
  const con = censoPanel("settings:\n  content:\n    merge: true\ncontent:\n  - name: a\n    type: file\n    fields:\n      - { name: t, type: string }\n");
  assert.equal(con.conservaOcultos, true);
  assert.equal(censoPanel(PANEL).conservaOcultos, false);
  assert.equal(juntarCensos([con, censoPanel(PANEL)]).conservanOcultos, 1);
});
