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
