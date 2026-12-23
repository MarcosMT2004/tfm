import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { leerDatos } from "../cliente-torpe/datos.js";
import { elegirCampos, type Elegido } from "./webs-nuevas-campos.js";
import { CASOS, casosDe, ponerValor } from "./webs-nuevas-casos.js";

const copiaDemo = () => {
  const c = mkdtempSync(join(tmpdir(), "nuevas-"));
  cpSync("plantillas/demo", c, { recursive: true });
  return c;
};
const datos = leerDatos("plantillas/demo/datos/inicio.json", "json");
const web = JSON.stringify(datos);

test("elige los campos solo, y solo si se ven en la web", () => {
  const c = elegirCampos("plantillas/demo", ".pages.yml", web, web);
  assert.equal(c.titulo?.valor, datos.titulo);
  assert.equal(c.parrafo?.valor, datos.presentacion);
  assert.equal(c.enlace?.valor, datos.correo);
  assert.equal(c.lista?.valor.length, datos.platos.length);
  assert.equal(elegirCampos("plantillas/demo", ".pages.yml", "otra web", "").titulo, undefined);
});

test("cada caso tiene un nombre distinto y hay malos y normales de las dos familias", () => {
  assert.equal(new Set(CASOS.map((c) => c.id)).size, CASOS.length);
  for (const f of ["conocida", "nueva", "final", "otra", "cerrada"]) for (const m of [true, false]) assert.ok(CASOS.filter((c) => c.familia === f && c.malo === m).length >= 8);
});

test("los cambios de un campo cambian ese campo y nada más", () => {
  const campos = elegirCampos("plantillas/demo", ".pages.yml", web, web);
  for (const k of casosDe(campos, ["conocida", "nueva", "final", "otra", "cerrada"]).filter((c) => c.valor)) {
    const carpeta = copiaDemo();
    const x = { carpeta, campos, idioma: "es" as const, fotos: "" };
    ponerValor(x, campos[k.campo] as Elegido, (v) => k.valor!(v, x));
    const despues = JSON.parse(readFileSync(join(carpeta, "datos/inicio.json"), "utf-8"));
    const distintas = Object.keys(datos).filter((n) => JSON.stringify(datos[n]) !== JSON.stringify(despues[n]));
    assert.equal(distintas.length, 1, `${k.id}: ${distintas}`);
  }
});
