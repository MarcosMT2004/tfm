// Las reglas del panel, juntas por lo que evitan y con el nombre que ve el cliente en su panel.
import { test } from "node:test";
import assert from "node:assert/strict";
import { agruparPorTipo, nombreEnElPanel } from "./reglas-por-tipo.js";
import type { Regla } from "../cliente-torpe/reglas.js";

const PANEL = `content:
  - name: inicio
    label: Portada
    type: file
    fields:
      - { name: titulo, label: Título, type: string }
      - name: obras
        label: Obras (las que quieras)
        type: object
        list: true
        fields: [{ name: alt, label: Qué se ve en la foto, type: string }, { name: sin_nombre, type: string }]
`;
const r = (nombres: string[], clave: string, valor: any, mensaje?: string): Regla => ({ campo: `inicio.${nombres.join(".")}`, defRuta: { entrada: 0, nombres }, clave, valor, mensaje, porque: "x", origen: "prueba" }) as Regla;

test("nombreEnElPanel: como lo lee el cliente, no como se llama en los datos", () => {
  assert.equal(nombreEnElPanel(PANEL, r(["titulo"], "required", true)), "Portada › Título");
  assert.equal(nombreEnElPanel(PANEL, r(["obras", "alt"], "required", true)), "Portada › Obras › Qué se ve en la foto");
  assert.equal(nombreEnElPanel(PANEL, r(["obras", "sin_nombre"], "required", true)), "Portada › Obras › Sin nombre");
  assert.equal(nombreEnElPanel(undefined, r(["obras", "alt"], "required", true)), "Obras › Alt", "sin el panel, lo que se pueda");
  assert.equal(nombreEnElPanel(PANEL, { campo: "inicio.obras[2].alt" }), "Portada › Obras › Qué se ve en la foto", "también con el campo a secas, como salen los fallos");
  assert.equal(nombreEnElPanel(PANEL, { campo: "otra.cosa" }), "Cosa");
});

test("agruparPorTipo: una fila por lo que evitan, con sus campos dentro y el límite de cada uno", () => {
  const reglas = [
    r(["titulo"], "pattern", "^[^<>]*$", "No uses los signos < ni >"),
    r(["titulo"], "pattern", "x", "Ninguna palabra de más de 24 letras seguidas"),
    r(["obras", "alt"], "pattern", "x", "Ninguna palabra de más de 42 letras seguidas"),
    r(["obras", "alt"], "required", true),
    r(["obras"], "list.min", 1),
    r(["obras"], "rara", 1),
  ];
  const tipos = agruparPorTipo(reglas, [0, 1, 2, 3, 4, 5], PANEL);
  assert.deepEqual(tipos.map((t) => [t.titulo, t.campos.length]), [["Que no se pueda pegar código", 1], ["Que no quepan palabras larguísimas", 2], ["Que no se quede vacío", 2], ["Otras", 1]]);
  assert.deepEqual(tipos[1].campos.map((c) => [c.nombre, c.limite, c.indices]), [["Portada › Título", "hasta 24 letras", [1]], ["Portada › Obras › Qué se ve en la foto", "hasta 42 letras", [2]]]);
  assert.deepEqual(agruparPorTipo(reglas, [3], PANEL).map((t) => t.titulo), ["Que no se quede vacío"], "solo las que se piden");
  // el mismo campo con el mismo límite en dos sitios es una sola línea que lleva las dos
  assert.deepEqual(agruparPorTipo([reglas[1], reglas[1]], [0, 1], PANEL)[0].campos.map((c) => c.indices), [[0, 1]]);
});

test("ultimaLinea: lo último que se puede leer de una tarea, sin títulos de paso ni líneas vacías", async () => {
  const { ultimaLinea } = await import("./paginas/anadir.js");
  assert.equal(ultimaLinea({ lineas: ["== Copiar", "Copiando 12 archivos", "", "== Probar"] }), "Copiando 12 archivos");
  assert.equal(ultimaLinea({ lineas: [] }), "");
});

test("motivoDelFallo: al pararse una tarea se dice por qué y qué hacer, no «Se ha parado»", async () => {
  const { motivoDelFallo } = await import("./paginas/anadir.js");
  const fin = ["✗ «Cliente Torpe» ha fallado (código 1).", "Se ha parado."];
  assert.deepEqual(motivoDelFallo({ lineas: ["== Copiar", "listo", "== Cliente Torpe", "Preparar · Taller", "No sé cómo se genera esta web.", "Qué hacer: escribe la orden.", ...fin] }), { que: "No sé cómo se genera esta web.", hacer: "Escribe la orden." });
  assert.deepEqual(motivoDelFallo({ lineas: ["== Copiar", "fatal: repository not found", ...fin] }), { que: "fatal: repository not found" });
  assert.deepEqual(motivoDelFallo({ lineas: ["== Copiar", ...fin] }), { que: "✗ «Cliente Torpe» ha fallado (código 1)." }, "si no dijo nada, al menos el paso");
});
