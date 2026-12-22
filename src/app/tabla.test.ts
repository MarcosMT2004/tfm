// Pruebas de «cargar contenido desde Excel» (ronda 8, función 4).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { aplicarTabla, convertir, destinos, emparejarColumnas, leerTabla, revisarTabla } from "./tabla.js";

test("leerTabla: lo que se copia de Excel (tabuladores, celdas con saltos y comillas) y un CSV español", () => {
  assert.deepEqual(leerTabla('Nombre\tPrecio\r\nPan\t"1,20"\r\n"Dos\nlíneas"\t"con ""comillas"""\r\n\r\n'), [["Nombre", "Precio"], ["Pan", "1,20"], ["Dos\nlíneas", 'con "comillas"']]);
  assert.deepEqual(leerTabla("Nombre;Precio\nPan;1,20\n"), [["Nombre", "Precio"], ["Pan", "1,20"]]);
  assert.deepEqual(leerTabla("Nombre,Precio\nPan,1.20\n"), [["Nombre", "Precio"], ["Pan", "1.20"]]);
  assert.deepEqual(leerTabla("  \n"), []);
});

const CAMPOS = [
  { name: "titulo", label: "Nombre del plato", type: "string", required: true, options: { maxlength: 20 } },
  { name: "precio", label: "Precio (€)", type: "number" },
  { name: "vegano", label: "¿Es vegano?", type: "boolean" },
  { name: "fecha", label: "Fecha", type: "date" },
  { name: "tipo", label: "Tipo", type: "select", options: { values: ["Entrante", "Postre"] } },
] as any[];

test("emparejarColumnas: por el nombre que ve el cliente o por el interno, sin tildes ni paréntesis", () => {
  assert.deepEqual(emparejarColumnas(["PRECIO", "Nombre del plato", "titulo", "Notas mías", "es vegano"], CAMPOS), ["precio", "titulo", undefined, undefined, "vegano"]);
});

test("convertir: números, fechas, sí/no y listas de opciones escritos a la española", () => {
  assert.equal(convertir("1.234,50 €", CAMPOS[1]).valor, 1234.5);
  assert.equal(convertir("12.5", CAMPOS[1]).valor, 12.5);
  assert.match(convertir("gratis", CAMPOS[1]).fallo!, /número/);
  assert.equal(convertir("Sí", CAMPOS[2]).valor, true);
  assert.equal(convertir("", CAMPOS[2]).valor, undefined);
  assert.equal(convertir("5/8/2026", CAMPOS[3]).valor, "2026-08-05");
  assert.match(convertir("31/02/2026", CAMPOS[3]).fallo!, /fecha/);
  assert.equal(convertir("postre", CAMPOS[4]).valor, "Postre");
  assert.match(convertir("Bebida", CAMPOS[4]).fallo!, /Entrante, Postre/);
});

test("revisarTabla: dice la fila y la columna de cada fallo, con las reglas del panel", () => {
  const { filas, fallos } = revisarTabla([["Nombre del plato", "Precio"], ["Un nombre que es larguísimo", "3"], ["", "x"], ["Flan", "2,5"]], ["titulo", "precio"], CAMPOS);
  assert.deepEqual(filas[2], { titulo: "Flan", precio: 2.5 });
  assert.deepEqual(fallos.map((f) => [f.fila, f.columna]), [[2, "Nombre del plato"], [3, "Nombre del plato"], [3, "Precio"]]);
  assert.match(fallos[0].que, /27 letras.*20/);
  assert.match(fallos[1].que, /falta/i);
});

function web() {
  const dir = mkdtempSync(join(tmpdir(), "tabla-"));
  mkdirSync(join(dir, "noticias"));
  writeFileSync(join(dir, ".pages.yml"), `content:
  - { name: carta, label: Carta, type: file, path: carta.json, fields: [{ name: platos, label: Platos, type: object, list: { max: 3 }, fields: [{ name: titulo, type: string }] }] }
  - { name: noticias, label: Noticias, type: collection, path: noticias, fields: [{ name: title, label: Título, type: string }, { name: body, type: rich-text }] }
`);
  writeFileSync(join(dir, "carta.json"), '{"platos":[{"titulo":"Sopa"}]}');
  writeFileSync(join(dir, "noticias/hola.md"), "---\ntitle: Hola\n---\nTexto\n");
  return dir;
}

test("destinos: las listas y las colecciones del panel, con cuántas entradas hay y cuántas caben", () => {
  assert.deepEqual(destinos(web(), ".pages.yml").map((d) => [d.id, d.etiqueta, d.hay, d.maximo]), [["carta.json:platos", "Carta › Platos", 1, 3], ["noticias/", "Noticias", 1, undefined]]);
});

test("aplicarTabla: añade al final de la lista, o una entrada nueva por fila sin pisar las que hay", () => {
  const dir = web();
  const [lista, coleccion] = destinos(dir, ".pages.yml");
  assert.deepEqual(aplicarTabla(dir, lista, [{ titulo: "Flan" }]), ["carta.json"]);
  assert.deepEqual(JSON.parse(readFileSync(join(dir, "carta.json"), "utf-8")).platos, [{ titulo: "Sopa" }, { titulo: "Flan" }]);
  assert.throws(() => aplicarTabla(dir, lista, [{ titulo: "a" }, { titulo: "b" }]), /caben 3/);
  assert.deepEqual(aplicarTabla(dir, coleccion, [{ title: "¡Hola!", body: "Uno" }, { title: "Año nuevo" }]), ["noticias/hola-2.md", "noticias/ano-nuevo.md"]);
  assert.match(readFileSync(join(dir, "noticias/hola-2.md"), "utf-8"), /title: ¡Hola!\n---\nUno/);
});
