// Pruebas de «cargar contenido desde Excel» (ronda 8, función 4).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { aplicarCarga, aTexto, convertir, desdeLosTitulos, destinos, emparejarColumnas, leerTabla, prepararCarga } from "./tabla.js";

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
  assert.equal(convertir("1.200 €", CAMPOS[1]).valor, 1200);
  assert.match(convertir("gratis", CAMPOS[1]).fallo!, /número/);
  assert.equal(convertir("Sí", CAMPOS[2]).valor, true);
  assert.equal(convertir("", CAMPOS[2]).valor, undefined);
  assert.equal(convertir("5/8/2026", CAMPOS[3]).valor, "2026-08-05");
  assert.match(convertir("31/02/2026", CAMPOS[3]).fallo!, /fecha/);
  assert.equal(convertir("postre", CAMPOS[4]).valor, "Postre");
  assert.match(convertir("Bebida", CAMPOS[4]).fallo!, /Entrante, Postre/);
});

const COLUMNAS = ["titulo", "precio"];
const HOY = { campos: CAMPOS, actuales: [{ titulo: "Sopa", precio: 5, tipo: "Entrante" }, { titulo: "Flan", precio: 3 }, { titulo: "Té" }] };

test("prepararCarga: dice la fila y la columna de cada fallo, con las reglas del panel", () => {
  const { filas } = prepararCarga([["Nombre del plato", "Precio"], ["Un nombre que es larguísimo", "3"], ["", "x"], ["Natillas", "2,5"]], COLUMNAS, HOY);
  assert.deepEqual(filas[2], { n: 3, estado: "nueva", valores: { titulo: "Natillas", precio: 2.5 }, antes: {}, fallos: [] });
  assert.deepEqual(filas.map((f) => f.fallos.map((x) => x.columna)), [[0], [0, 1], []]);
  assert.match(filas[0].fallos[0].que, /27 letras.*20/);
  assert.match(filas[1].fallos[0].que, /falta/i);
  // si la hoja no trae una columna obligatoria, se dice cuál
  assert.match(prepararCarga([["Precio"], ["3"]], ["precio"], HOY).filas[0].fallos[0].que, /Nombre del plato/);
});

test("prepararCarga: lo que ya está se cambia, y solo en lo que la hoja dice distinto", () => {
  const c = prepararCarga([["Plato", "Precio"], ["SOPA ", "6,50 €"], ["Flan", "3,00"], ["Pan", "1"], ["Té", ""]], COLUMNAS, HOY);
  assert.equal(c.clave, "titulo");
  assert.deepEqual(c.filas.map((f) => f.estado), ["cambia", "igual", "nueva", "igual"]);
  // el nombre en mayúsculas no cuenta como cambio; una tilde que faltaba, sí
  assert.deepEqual([c.filas[0].valores, c.filas[0].antes], [{ precio: 6.5 }, { precio: "5" }]);
  assert.deepEqual(prepararCarga([["Plato"], ["Te"]], ["titulo"], HOY).filas[0].valores, { titulo: "Te" });
  assert.deepEqual([c.noEstan, c.quedan], [[], 4]);
});

test("prepararCarga: una columna que falta no estorba si la entrada ya está, y se sabe lo que no viene en la hoja", () => {
  const c = prepararCarga([["Plato", "Precio"], ["Flan", "4"]], COLUMNAS, { ...HOY, campos: CAMPOS.map((x) => ({ ...x, required: x.name !== "precio" })) }, { quitar: true });
  assert.deepEqual([c.filas[0].estado, c.noEstan, c.quedan], ["cambia", [0, 2], 1]);
});

test("prepararCarga: los repetidos no se adivinan, y una fila se puede dejar fuera", () => {
  const tabla = [["Plato", "Precio"], ["Flan", "4"], ["flan", "5"]];
  assert.match(prepararCarga(tabla, COLUMNAS, HOY).filas[1].fallos[0].que, /repetida.*fila 1/);
  const c = prepararCarga(tabla, COLUMNAS, HOY, { fuera: new Set([1]) });
  assert.deepEqual(c.filas.map((f) => f.estado), ["fuera", "cambia"]);
  const dos = { campos: CAMPOS, actuales: [{ titulo: "Flan" }, { titulo: "flan" }] };
  assert.match(prepararCarga(tabla, COLUMNAS, dos, { clave: "titulo" }).filas[0].fallos[0].que, /hay 2/);
  assert.deepEqual(prepararCarga(tabla, COLUMNAS, dos).filas.map((f) => f.estado), ["nueva", "nueva"]); // sin nada que los distinga, se añaden
  assert.deepEqual(prepararCarga(tabla, COLUMNAS, HOY, { soloAnadir: true }).filas.map((f) => f.estado), ["nueva", "nueva"]);
});

test("desdeLosTitulos y aTexto: se salta el rótulo de arriba, y la tabla va y vuelve igual", () => {
  const tabla = [["BAR PEPE"], ["Nombre del plato", "Precio"], ['Dos\nlíneas y "comillas"', "1"], ["Uno;dos", "2"]];
  assert.deepEqual(desdeLosTitulos(tabla, CAMPOS), tabla.slice(1));
  assert.deepEqual(desdeLosTitulos([["A"], ["B"]], CAMPOS), [["A"], ["B"]]);
  assert.deepEqual(leerTabla(aTexto(tabla)), tabla);
});

function web() {
  const dir = mkdtempSync(join(tmpdir(), "tabla-"));
  mkdirSync(join(dir, "noticias"));
  writeFileSync(join(dir, ".pages.yml"), `content:
  - { name: carta, label: Carta, type: file, path: carta.json, fields: [{ name: platos, label: Platos, type: object, list: { max: 3 }, fields: [{ name: titulo, type: string }, { name: foto, type: image }] }] }
  - { name: noticias, label: Noticias, type: collection, path: noticias, fields: [{ name: title, label: Título, type: string }, { name: body, type: rich-text }] }
`);
  writeFileSync(join(dir, "carta.json"), '{"platos":[{"titulo":"Sopa"}]}');
  writeFileSync(join(dir, "noticias/hola.md"), "---\ntitle: Hola\n---\nTexto\n");
  return dir;
}

test("destinos: las listas y las colecciones del panel, con cuántas entradas hay y cuántas caben", () => {
  assert.deepEqual(destinos(web(), ".pages.yml").map((d) => [d.id, d.etiqueta, d.hay, d.maximo]), [["carta.json:platos", "Carta › Platos", 1, 3], ["noticias/", "Noticias", 1, undefined]]);
});

const cargar = (dir: string, i: number, tabla: string[][], o = {}) => {
  const d = destinos(dir, ".pages.yml")[i];
  return aplicarCarga(dir, d, prepararCarga(tabla, emparejarColumnas(tabla[0], d.campos), d, o), (o as any).quitar);
};

test("aplicarCarga: en una lista, cambia las que están, añade las nuevas y respeta lo que la hoja no trae", () => {
  const dir = web();
  writeFileSync(join(dir, "carta.json"), '{"otro":1,"platos":[{"titulo":"Sopa","foto":"a.jpg","precio":5},{"titulo":"Pan"}]}');
  assert.deepEqual(cargar(dir, 0, [["titulo", "foto"], ["SOPA", "b.jpg"], ["Flan", ""]]), { escritos: ["carta.json"], borrados: [] });
  const leer = () => JSON.parse(readFileSync(join(dir, "carta.json"), "utf-8"));
  assert.deepEqual(leer(), { otro: 1, platos: [{ titulo: "Sopa", foto: "b.jpg", precio: 5 }, { titulo: "Pan" }, { titulo: "Flan" }] });
  assert.throws(() => cargar(dir, 0, [["titulo"], ["Uno más"]]), /caben 3/);
  cargar(dir, 0, [["titulo"], ["Uno más"]], { quitar: true });
  assert.deepEqual(leer().platos, [{ titulo: "Uno más" }]);
});

test("aplicarCarga: en una colección, un archivo por entrada; al cambiarla no se pierde el texto", () => {
  const dir = web();
  assert.deepEqual(cargar(dir, 1, [["Título", "body"], ["¡Hola!", "Uno"], ["Año nuevo", "Dos"]], { soloAnadir: true }).escritos, ["noticias/hola-2.md", "noticias/ano-nuevo.md"]);
  assert.match(readFileSync(join(dir, "noticias/hola-2.md"), "utf-8"), /title: ¡Hola!\n---\nUno/);
  const r = cargar(dir, 1, [["Título"], ["Ano nuevo"]], { clave: "title", quitar: true });
  assert.deepEqual(r, { escritos: ["noticias/ano-nuevo.md"], borrados: ["noticias/hola-2.md", "noticias/hola.md"] });
  assert.match(readFileSync(join(dir, "noticias/ano-nuevo.md"), "utf-8"), /title: Ano nuevo\n---\nDos/);
});
