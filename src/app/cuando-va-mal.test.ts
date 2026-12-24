// Ronda 25 (23-12-2026): la app sin internet, con GitHub caído, con la clave caducada o cerrada a mitad de un trabajo.
// Todo contra un GitHub de mentira y en una carpeta temporal: nunca se tocan los datos de verdad.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer, type ServerResponse } from "node:http";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { AddressInfo } from "node:net";

const json = (r: ServerResponse, x: unknown, estado = 200, cabeceras = {}) => void r.writeHead(estado, { "Content-Type": "application/json", ...cabeceras }).end(JSON.stringify(x));
let contestar: (r: ServerResponse) => void = (r) => json(r, {}, 503);
const s = createServer((_q, r) => contestar(r)).listen(0, "127.0.0.1");
await new Promise((ok) => s.once("listening", ok));
s.unref();
process.chdir(mkdtempSync(join(tmpdir(), "va-mal-")));
process.env.GITHUB_API = `http://127.0.0.1:${(s.address() as AddressInfo).port}`;
process.env.GITHUB_TOKEN = "ghp_dementira";
process.env.CLIENTES = "datos/clientes.json";
mkdirSync("datos/tareas", { recursive: true });
writeFileSync("datos/webs.json", JSON.stringify({ webs: [{ id: "ana", nombre: "Web de Ana", tipo: "cliente", repo: "yo/ana" }] }));
// así queda en el disco una tarea si la app se cierra mientras trabaja
const aMedias = { id: "20261223100000-ana", titulo: "Revisar Web de Ana", webId: "ana", pasos: [{ titulo: "Copiar la web", orden: "x", args: [] }], pasoActual: 0, estado: "en-curso", inicio: Date.now(), volver: "/anadir?origen=yo%2Fana" };
writeFileSync(`datos/tareas/${aMedias.id}.json`, JSON.stringify(aMedias));
writeFileSync(`datos/tareas/${aMedias.id}.log`, "== Copiar la web\nRecibiendo archivos: 40 %\n");

const { vaciarCache, pedirConCache, falloDeGitHub } = await import("./github.js");
const { bandeja } = await import("./paginas/bandeja.js");
const { paginaBuscar } = await import("./paginas/buscar.js");
const { paginaTiempo } = await import("./paginas/tiempo.js");
const { noSePudo } = await import("./paginas/comun.js");
const { mensualWeb } = await import("./paginas/informe-mes.js");
const { resumenWeb } = await import("./paginas/resumen.js");
const { paginaTarea } = await import("./paginas/anadir.js");
const { lanzar, enCurso } = await import("./tareas.js");
const { buscarWeb } = await import("./registro.js");
const { explicarErrorGitHub } = await import("./estado.js");
const { lineaEdad } = await import("./vista.js");
const { guardarJson, leerJson } = await import("./guardar.js");
const caido = (r: ServerResponse) => json(r, {}, 503);
const cortado = (r: ServerResponse) => void r.destroy();
const con = (c: typeof contestar) => { contestar = c; vaciarCache(); };

test("Pendiente: si no se ha podido mirar ninguna web, no dice que todas están protegidas", async () => {
  con(caido);
  const p = await bandeja();
  assert.doesNotMatch(p, /Nada pendiente|protegidas y al día/);
  assert.match(p, /No se ha podido mirar/);
  assert.match(p, /GitHub está fallando ahora mismo/);
  assert.match(p, /Web de Ana/);
});

test("sin internet, los errores se dicen en español en todas las pantallas", async () => {
  con(cortado);
  for (const p of [await paginaBuscar({ q: "molino" }), await paginaTiempo("ana"), await mensualWeb(buscarWeb("ana")!)]) {
    assert.match(p, /No hay conexión con GitHub/);
    assert.doesNotMatch(p.replace(/<details>.*?<\/details>/gs, ""), /fetch failed|GitHub respondió|JSON/);
  }
});

test("una wifi que pide entrar (contesta con una página) cuenta como estar sin conexión", async () => {
  con((r) => void r.writeHead(200, { "Content-Type": "text/html" }).end("<html>Bienvenido al hotel</html>"));
  assert.match(await paginaTiempo("ana"), /No hay conexión con GitHub/);
});

test("Buscar: si no se ha podido mirar en ninguna web, no dice que el texto no sale en ninguna", async () => {
  con(caido);
  assert.doesNotMatch(await paginaBuscar({ q: "molino" }), /no sale en ninguna web/);
});

test("el informe del mes no se ofrece si no se sabe qué ha cambiado el cliente", async () => {
  con(caido);
  const p = await mensualWeb(buscarWeb("ana")!);
  assert.doesNotMatch(p, /Descargar el PDF|No has hecho cambios/);
});

test("la clave caducada se dice como tal: no se piden permisos que no arreglarían nada", async () => {
  con((r) => json(r, { message: "Bad credentials" }, 401));
  const p = await paginaTiempo("ana");
  assert.match(p, /clave de GitHub no vale/);
  assert.doesNotMatch(p, /permiso de escritura/);
});

test("con datos viejos en pantalla se dice por qué no llegan los nuevos, y se olvida al volver GitHub", async () => {
  con((r) => json(r, {}, 401));
  await pedirConCache("/x").catch(() => {});
  assert.match(lineaEdad(7200, explicarErrorGitHub(falloDeGitHub(), "")), /hace 2 h.*clave de GitHub no vale/s);
  con((r) => json(r, {}));
  await pedirConCache("/x");
  assert.equal(falloDeGitHub(), undefined);
});

test("una tarea que se quedó a medias al cerrar la app sale parada, con lo que pasó y cómo seguir", () => {
  const p = paginaTarea(aMedias.id)!;
  assert.match(p, /No ha terminado/);
  assert.match(p, /se cerró/);
  assert.match(p, /Volver a intentarlo/);
  assert.equal(enCurso("ana"), undefined, "no impide volver a empezar");
});

test("una tarea se guarda al empezar, para encontrarla si la app se cierra", () => {
  const t = lanzar({ titulo: "Larga", webId: "otra", pasos: [{ titulo: "Esperar", orden: process.execPath, args: ["-e", ""] }] });
  assert.equal(JSON.parse(readFileSync(`datos/tareas/${t.id}.json`, "utf-8")).estado, "en-curso");
});

test("guardarJson no deja nunca un archivo a medias, y uno dañado se dice con su nombre", () => {
  guardarJson("datos/nuevo/a.json", { v: 1 });
  assert.deepEqual(leerJson("datos/nuevo/a.json", {}), { v: 1 });
  assert.throws(() => guardarJson("datos/nuevo/a.json", { v: 1n }));
  assert.deepEqual(leerJson("datos/nuevo/a.json", {}), { v: 1 }, "si falla al guardar, sigue lo de antes");
  assert.deepEqual(readdirSync("datos/nuevo"), ["a.json"], "no quedan archivos provisionales");
  assert.deepEqual(leerJson("datos/no-esta.json", []), []);
  writeFileSync("datos/roto.json", '{"v":');
  assert.throws(() => leerJson("datos/roto.json", {}), /datos\/roto\.json.*dañado/);
});

test("la ficha no llama «Instalar el Guardián» a la pestaña si no se sabe si ya lo tiene", async () => {
  con(caido);
  const w = { ...buscarWeb("ana")!, resultados: "resultados/ana" };
  mkdirSync("resultados/ana/instalar", { recursive: true });
  assert.doesNotMatch(await resumenWeb(w), /Instalar el Guardián/);
});

// la última: mientras dura el tope, la app ya no pregunta nada más
test("el tope de preguntas de GitHub dice a qué hora vuelve", async () => {
  const hora = new Date(Date.now() + 25 * 60_000);
  con((r) => json(r, { message: "API rate limit exceeded" }, 403, { "x-ratelimit-remaining": "0", "x-ratelimit-reset": String(Math.floor(+hora / 1000)) }));
  const e = await pedirConCache("/tope").catch((x) => x);
  const dicha = hora.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
  assert.ok(explicarErrorGitHub(e, "yo/ana").includes(dicha));
  assert.doesNotMatch(String(noSePudo("No se ha podido leer", e, "/")), /permiso de escritura/);
});
