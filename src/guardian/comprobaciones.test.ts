// Pruebas de las comprobaciones rápidas del Guardián (revisión del 12-12).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { comprobacionesRapidas } from "./comprobaciones.js";
import type { Diferencias } from "./cambios.js";

function web(datos: object): { carpeta: string; dif: Diferencias } {
  const carpeta = mkdtempSync(join(tmpdir(), "comprobar-"));
  mkdirSync(join(carpeta, "datos"));
  writeFileSync(join(carpeta, "datos/obras.json"), JSON.stringify(datos));
  writeFileSync(join(carpeta, ".pages.yml"), "content: []\n");
  const dif: Diferencias = {
    archivos: [{ archivo: "datos/obras.json", formato: "json", campos: [], etiqueta: "Obras" }],
    cambios: [],
    entradasNuevas: [],
    entradasBorradas: [],
    renombradas: [],
    fotosNuevas: [],
    fotosBorradas: ["img/1.jpg"],
    medios: [{ input: "img", output: "/img" }],
  };
  return { carpeta, dif };
}

test("comprobacionesRapidas: borrar «1.jpg» no frena si solo se usa «obra-1.jpg» (otro nombre que lo contiene)", () => {
  const { carpeta, dif } = web({ foto: "/img/obra-1.jpg" });
  assert.deepEqual(comprobacionesRapidas(dif, carpeta), []);
});

test("comprobacionesRapidas: borrar una foto que se sigue usando sí frena", () => {
  const { carpeta, dif } = web({ foto: "/img/1.jpg" });
  const avisos = comprobacionesRapidas(dif, carpeta);
  assert.equal(avisos.length, 1);
  assert.ok(avisos[0].grave);
  assert.match(avisos[0].que, /se ha borrado la foto «1\.jpg»/);
});

test("comprobacionesRapidas: también la reconoce escrita solo con el nombre («1.jpg», como en Ajat)", () => {
  const { carpeta, dif } = web({ foto: "1.jpg" });
  assert.equal(comprobacionesRapidas(dif, carpeta).length, 1);
});

test("comprobacionesRapidas: una referencia rota dentro de un archivo que es una lista entera también frena", () => {
  const carpeta = mkdtempSync(join(tmpdir(), "comprobar-"));
  mkdirSync(join(carpeta, "datos/autores"), { recursive: true });
  writeFileSync(join(carpeta, "datos/autores/ana.json"), "{}");
  writeFileSync(join(carpeta, "datos/noticias.json"), JSON.stringify([{ autor: "ana" }, { autor: "pepe" }]));
  writeFileSync(join(carpeta, ".pages.yml"), "content:\n  - name: autores\n    type: collection\n    path: datos/autores\n  - name: noticias\n    type: file\n    path: datos/noticias.json\n    list: true\n");
  const campos = [{ name: "autor", type: "reference", options: { collection: "autores" } }] as any;
  const dif: Diferencias = {
    archivos: [{ archivo: "datos/noticias.json", formato: "json", campos, etiqueta: "Noticias" }],
    cambios: [{ archivo: "datos/noticias.json", formato: "json", ruta: [1, "autor"], etiqueta: "Noticias (nº 2) › autor", antes: "ana", despues: "pepe" }],
    entradasNuevas: [], entradasBorradas: [], renombradas: [], fotosNuevas: [], fotosBorradas: [], medios: [],
  };
  const avisos = comprobacionesRapidas(dif, carpeta);
  assert.equal(avisos.length, 1);
  assert.match(avisos[0].que, /apunta a «pepe», que no existe/);
});

test("comprobacionesRapidas: si la carpeta de la colección a la que apunta no existe, no se sabe qué hay: no frena", () => {
  // web de la olimpiada: el panel dice «src/content/authors», pero los autores están en authors.yml
  const carpeta = mkdtempSync(join(tmpdir(), "comprobar-"));
  mkdirSync(join(carpeta, "datos"));
  writeFileSync(join(carpeta, "datos/post.json"), JSON.stringify({ titulo: "Hola", autor: "rodrigo" }));
  writeFileSync(join(carpeta, ".pages.yml"), "content:\n  - name: autores\n    type: collection\n    path: src/content/authors\n");
  const campos = [{ name: "titulo", type: "string" }, { name: "autor", type: "reference", options: { collection: "autores" } }] as any;
  const dif: Diferencias = {
    archivos: [{ archivo: "datos/post.json", formato: "json", campos, etiqueta: "Post" }],
    cambios: [{ archivo: "datos/post.json", formato: "json", ruta: ["titulo"], etiqueta: "Post › titulo", antes: "Hola", despues: "Adiós" }],
    entradasNuevas: [], entradasBorradas: [], renombradas: [], fotosNuevas: [], fotosBorradas: [], medios: [],
  };
  assert.deepEqual(comprobacionesRapidas(dif, carpeta), []);
});

test("comprobacionesRapidas: si en el campo de la foto queda una carpeta o un «#», se avisa y el Guardián no se cae", () => {
  for (const despues of ["#", "/img/", "img"]) {
    const { carpeta, dif } = web({ foto: despues });
    mkdirSync(join(carpeta, "img"));
    mkdirSync(join(carpeta, "public"));
    dif.fotosBorradas = [];
    dif.cambios = [{ archivo: "datos/obras.json", formato: "json", ruta: ["foto"], etiqueta: "Obras › Foto", def: { name: "foto", type: "image" }, antes: "/img/a.jpg", despues }];
    const avisos = comprobacionesRapidas(dif, carpeta);
    assert.equal(avisos.length, 1, despues);
    assert.ok(avisos[0].grave);
    assert.match(avisos[0].que, new RegExp(`«${despues}» no existe`));
  }
});
