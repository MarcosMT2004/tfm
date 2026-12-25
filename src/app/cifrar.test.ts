// Seguridad (25-12): la clave de GitHub y los clientes se guardan cifrados. En Windows, con su cifrado de verdad
// (lo prueba el flujo «Comprobar en Windows»); en los demás, con uno de mentira que hace lo mismo.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { cifrar, cifrarLoDeAntes, descifrar, estaCifrado, guardallaves, olvidarLlave } from "./cifrar.js";
import { guardarJson, leerJson } from "./guardar.js";
import { empaquetarDatos, ponerDatos } from "./llevar-datos.js";
import { leerZip } from "./zip.js";

const deVerdad = guardallaves.usar;
/** Otro usuario no abre lo que cerró este. */
const deUsuario = (quien: string) => (que: string, x: string) => (que === "Protect" ? `${quien}:${x}` : x.startsWith(`${quien}:`) ? x.slice(quien.length + 1) : undefined);

function carpeta() {
  process.chdir(mkdtempSync(join(tmpdir(), "cifrar-")));
  mkdirSync("datos");
  guardallaves.usar = deVerdad ?? deUsuario("marcos");
  olvidarLlave();
}

test("los clientes se guardan cifrados y se leen igual, también al volver a abrir la app", () => {
  carpeta();
  guardarJson("datos/clientes.json", [{ nombre: "Peña" }]);
  guardarJson("datos/webs.json", { webs: [] });
  assert.ok(estaCifrado(readFileSync("datos/clientes.json", "utf-8")));
  assert.ok(!readFileSync("datos/clientes.json", "utf-8").includes("Peña"));
  assert.ok(!estaCifrado(readFileSync("datos/webs.json", "utf-8")), "lo que no es privado se queda legible");
  olvidarLlave();
  assert.deepEqual(leerJson("datos/clientes.json", []), [{ nombre: "Peña" }]);
});

test("lo de antes, sin cifrar, se cifra al abrir la app; y lo ya cifrado no se toca", () => {
  carpeta();
  writeFileSync("datos/clientes.json", '[{"nombre":"Ana"}]');
  writeFileSync("datos/token-github.txt", "github_pat_x\n");
  cifrarLoDeAntes();
  const token = readFileSync("datos/token-github.txt", "utf-8");
  assert.ok(estaCifrado(token) && !token.includes("github_pat"));
  assert.equal(descifrar(token), "github_pat_x\n");
  assert.deepEqual(leerJson("datos/clientes.json", []), [{ nombre: "Ana" }]);
  cifrarLoDeAntes();
  assert.equal(readFileSync("datos/token-github.txt", "utf-8"), token);
  assert.deepEqual(readdirSync("datos").sort(), ["clientes.json", "llave.txt", "token-github.txt"], "no quedan archivos sueltos sin cifrar");
});

test("un archivo cambiado a mano o de otro usuario no se toma por vacío, y su llave no se tira", () => {
  carpeta();
  guardallaves.usar = deUsuario("marcos");
  guardarJson("datos/clientes.json", [1]);
  guardallaves.usar = deUsuario("otro");
  olvidarLlave();
  assert.throws(() => leerJson("datos/clientes.json", []), /clientes\.json.*otro usuario de Windows/);
  cifrar("algo nuevo");
  assert.ok(readdirSync("datos").some((f) => f.startsWith("llave-vieja-")));
  const c = cifrar("hola").trim();
  assert.throws(() => descifrar(c.slice(0, -4) + "AAAA"));
});

test("si no se puede cifrar, se guarda como antes: no se pierde nada", () => {
  carpeta();
  guardallaves.usar = () => undefined;
  guardarJson("datos/clientes.json", [1]);
  assert.deepEqual(JSON.parse(readFileSync("datos/clientes.json", "utf-8")), [1]);
  assert.ok(!existsSync("datos/llave.txt"));
});

test("«Llevar tus datos»: el .zip sale legible (la llave es de este ordenador) y al traerlo se cifra", () => {
  carpeta();
  guardarJson("datos/clientes.json", [{ nombre: "Ana" }]);
  const zip = empaquetarDatos();
  assert.deepEqual(JSON.parse(leerZip(zip).get("clientes.json")!.toString("utf-8")), [{ nombre: "Ana" }]);
  guardarJson("datos/clientes.json", []);
  ponerDatos(zip);
  assert.ok(estaCifrado(readFileSync("datos/clientes.json", "utf-8")));
  assert.deepEqual(leerJson("datos/clientes.json", []), [{ nombre: "Ana" }]);
});
