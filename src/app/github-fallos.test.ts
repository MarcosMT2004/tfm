// Revisión del código del 23-12-2026: fallos de GitHub y del disco que dejaban la app colgada, caída o con datos falsos.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { AddressInfo } from "node:net";
import { deflateRawSync } from "node:zlib";

let contestar: (req: IncomingMessage, res: ServerResponse) => void = () => {};
const s = createServer((q, r) => contestar(q, r)).listen(0, "127.0.0.1");
await new Promise((ok) => s.once("listening", ok));
s.unref();
process.env.GITHUB_API = `http://127.0.0.1:${(s.address() as AddressInfo).port}`;
process.env.GITHUB_TOKEN = "ghp_dementira";
process.env.GITHUB_ESPERA = "300";
const carpeta = mkdtempSync(join(tmpdir(), "fallos-"));
process.env.GUARDIAN_CACHE_DISCO = carpeta; // una carpeta: escribir ahí falla, como con el archivo bloqueado en Windows
const { pedirConCache, leerArchivo, historial, arregloDeEjecucion, vaciarCache } = await import("./github.js");
const json = (r: ServerResponse, x: unknown, estado = 200) => r.writeHead(estado, { "Content-Type": "application/json" }).end(JSON.stringify(x));

/** Un zip de un solo archivo, como los artefactos de GitHub. */
function zip(nombre: string, texto: string): Buffer {
  const n = Buffer.from(nombre), datos = Buffer.from(texto), c = deflateRawSync(datos);
  const l = Buffer.alloc(30), d = Buffer.alloc(46), f = Buffer.alloc(22);
  l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(8, 8); l.writeUInt32LE(c.length, 18); l.writeUInt32LE(datos.length, 22); l.writeUInt16LE(n.length, 26);
  d.writeUInt32LE(0x02014b50, 0); d.writeUInt16LE(8, 10); d.writeUInt32LE(c.length, 20); d.writeUInt32LE(datos.length, 24); d.writeUInt16LE(n.length, 28);
  const inicio = l.length + n.length + c.length;
  f.writeUInt32LE(0x06054b50, 0); f.writeUInt16LE(1, 8); f.writeUInt16LE(1, 10); f.writeUInt32LE(d.length + n.length, 12); f.writeUInt32LE(inicio, 16);
  return Buffer.concat([l, n, c, d, n, f]);
}

test("si no se puede guardar en el disco lo leído, la app sigue viva", async () => {
  contestar = (_q, r) => json(r, { v: 1 });
  assert.deepEqual(await pedirConCache("/uno"), { v: 1 });
  await new Promise((ok) => setTimeout(ok, 350)); // se guarda 0,2 s después: ahí se caía
  vaciarCache(); // el botón «Actualizar» tampoco puede fallar por eso
});

test("si GitHub no contesta, se deja de esperar", async () => {
  contestar = () => {};
  await assert.rejects(pedirConCache("/nunca"));
});

test("leerArchivo: nombres con almohadilla o interrogación, y archivos de más de 1 MB", async () => {
  const pedidas: string[] = [];
  contestar = (q, r) => {
    pedidas.push(q.url!);
    if (q.url!.includes("/git/blobs/grande")) return json(r, { content: Buffer.from("entero").toString("base64"), encoding: "base64" });
    if (q.url!.includes("grande")) return json(r, { content: "", encoding: "none", sha: "grande", size: 2_000_000 });
    json(r, { content: Buffer.from("hola").toString("base64"), encoding: "base64" });
  };
  assert.equal(await leerArchivo("yo/w", "datos/plato #1?.json", "contenido", true), "hola");
  assert.equal(pedidas[0], "/repos/yo/w/contents/datos/plato%20%231%3F.json?ref=contenido");
  // de uno grande, GitHub manda el contenido vacío: proponer un cambio con eso lo borraría
  assert.equal(await leerArchivo("yo/w", "grande.json", "contenido", true), "entero");
});

test("historial: un archivo guardado a medias se vuelve a leer, no tira el historial entero", async () => {
  const guardado = join("datos", "cache", "prueba__cortado");
  mkdirSync(guardado, { recursive: true });
  writeFileSync(join(guardado, "77.json"), '{"estado":"publi');
  contestar = (q, r) => {
    if (q.url!.includes("guardian.yml/runs")) return json(r, { workflow_runs: [{ id: 77, status: "completed", conclusion: "success", head_branch: "contenido", created_at: "2026-12-20T10:00:00Z", display_title: "x" }] });
    if (q.url!.endsWith("/artifacts")) return json(r, { artifacts: [] });
    if (q.url!.endsWith("/jobs")) return json(r, { jobs: [] });
    json(r, {}, 404);
  };
  try {
    assert.equal((await historial("prueba/cortado"))[0].estado, "publicado");
  } finally {
    rmSync(guardado, { recursive: true, force: true });
  }
  assert.ok(!existsSync(guardado));
});

test("arregloDeEjecucion: un corte de GitHub no se cuenta como que el cliente ha vuelto a guardar", async () => {
  const arreglo = zip("arreglo/arreglo.json", JSON.stringify({ huellas: { "datos/a.json": "abc" }, textos: [], fotos: [] }));
  let estado = 500;
  contestar = (q, r) => {
    if (q.url!.endsWith("/artifacts")) return json(r, { artifacts: [{ id: 1, name: "guardian", expired: false }] });
    if (q.url!.endsWith("/zip")) return void r.writeHead(200).end(arreglo);
    json(r, {}, estado);
  };
  await assert.rejects(arregloDeEjecucion("yo/w", 5), /500/);
  estado = 404; // el archivo ya no está: eso sí es un cambio del cliente
  assert.deepEqual((await arregloDeEjecucion("yo/w", 5))!.cambiados, ["datos/a.json"]);
});

test("historial: si no se puede leer el aviso de un cambio frenado, sigue saliendo frenado la segunda vez (salía «El Guardián falló»)", async () => {
  contestar = (q, r) => {
    if (q.url!.includes("/runs?")) return json(r, { workflow_runs: [{ id: 987654, html_url: "", created_at: "2026-12-23T17:17:15Z", head_branch: "contenido", display_title: "Delete a.jpg (via Pages CMS)", status: "completed", conclusion: "failure" }] });
    if (q.url!.endsWith("/jobs")) return json(r, { jobs: [{ id: 1, name: "revisar", conclusion: "failure", steps: [{ name: "Marcar como fallido si no se publica", conclusion: "failure" }] }] });
    json(r, {}, 503); // el aviso no se puede bajar
  };
  assert.equal((await historial("yo/cortado"))[0].estado, "frenado");
  assert.equal((await historial("yo/cortado"))[0].estado, "frenado");
});

test("historial: sin poder leer el aviso, un cambio que espera el visto bueno no sale como publicado (visto en GitHub de verdad)", async () => {
  let trabajos: { name: string; conclusion: string; steps?: { name: string; conclusion: string }[] }[] = [];
  contestar = (q, r) => {
    const id = Number(/yo\/espera(\d)/.exec(q.url!)?.[1]);
    if (q.url!.includes("/runs?")) return json(r, { workflow_runs: [{ id: 987660 + id, html_url: "", created_at: "2026-12-23T17:21:29Z", head_branch: "contenido", display_title: "Update a.json (via Pages CMS)", status: "completed", conclusion: "success" }] });
    if (q.url!.endsWith("/jobs")) return json(r, { jobs: trabajos });
    json(r, {}, 503);
  };
  const casos = [["success", "skipped", "esperando"], ["skipped", "skipped", "agrupado"], ["success", "success", "publicado"]];
  for (const [i, [revisar, publicar, estado]] of casos.entries()) {
    trabajos = [{ name: "revisar", conclusion: revisar }, { name: "publicar", conclusion: publicar }];
    assert.equal((await historial(`yo/espera${i}`))[0].estado, estado);
  }
  trabajos = [{ name: "revisar", conclusion: "success" }]; // el Guardián de antes: un solo trabajo que revisa y publica
  assert.equal((await historial("yo/espera3"))[0].estado, "publicado");
  // «publicar» también se ejecuta para escribirle al cliente que su cambio espera: lo que cuenta es si pasó a main
  trabajos = [{ name: "revisar", conclusion: "success" }, { name: "publicar", conclusion: "success", steps: [{ name: "Publicar (pasar el cambio a main)", conclusion: "skipped" }, { name: "Correo al cliente", conclusion: "success" }] }];
  assert.equal((await historial("yo/espera4"))[0].estado, "esperando");
});
