// Pruebas de «Llevar tus datos a otro ordenador» (ronda 15).
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { empaquetarDatos, ponerDatos, queTrae } from "./llevar-datos.js";
import { crearZip, leerZip } from "./zip.js";

function datos(archivos: Record<string, string>) {
  const d = mkdtempSync(join(tmpdir(), "datos-"));
  mkdirSync(join(d, "maquetas/fotos"), { recursive: true });
  for (const [f, t] of Object.entries(archivos)) writeFileSync(join(d, f), t);
  return d;
}

test("va lo que ha escrito Marcos, con las maquetas, y nunca el token", () => {
  const d = datos({ "clientes.json": '[{"id":"a"},{"id":"b"}]', "token-github.txt": "ghp_secreto", "maquetas/bar.json": "{}", "maquetas/fotos/9a4d7cc20a3d89d0.jpg": "\u00ff\u00d8", "webs.json": "[]" });
  const zip = empaquetarDatos(d);
  assert.deepEqual([...leerZip(zip).keys()].sort(), ["clientes.json", "maquetas/bar.json", "maquetas/fotos/9a4d7cc20a3d89d0.jpg"]);
  assert.ok(!zip.includes("ghp_secreto"));
});

test("al traerlos se ve qué hay aquí y qué viene, y lo de aquí se guarda antes de cambiarlo", () => {
  const viene = empaquetarDatos(datos({ "clientes.json": '[{"id":"a"},{"id":"b"}]', "firma.json": "{}" }));
  const aqui = datos({ "clientes.json": '[{"id":"mio"}]', "tarifas.json": "{}" });
  assert.deepEqual(queTrae(viene, aqui).map((x) => [x.nombre, x.viene, x.aqui]), [["Clientes y cobros", "2", "1"], ["Tu firma y tu color", "sí", "no"]]);
  const copia = ponerDatos(viene, aqui);
  assert.equal(JSON.parse(readFileSync(join(aqui, "clientes.json"), "utf-8")).length, 2);
  assert.ok(existsSync(join(aqui, "tarifas.json")), "lo que el archivo no trae se queda");
  assert.match(readFileSync(join(copia, "clientes.json"), "utf-8"), /mio/);
});

test("un archivo que no es el suyo no escribe nada, ni fuera de su carpeta", () => {
  const aqui = datos({});
  assert.throws(() => queTrae(Buffer.from("hola"), aqui), /no es/);
  assert.throws(() => queTrae(crearZip(new Map([["../../malo.json", Buffer.from("{}")], ["token-github.txt", Buffer.from("x")]])), aqui), /no es/);
  assert.throws(() => queTrae(crearZip(new Map([["clientes.json", Buffer.from("{roto")]])), aqui), /dañado/);
  assert.deepEqual(readdirSync(aqui), ["maquetas"]);
});
