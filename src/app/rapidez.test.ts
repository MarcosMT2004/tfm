// Cambiar de pantalla tiene que ser instantáneo (22-12-2026). Marcos: «tarda mucho en cambiar de página cuando
// me manejo en el menú». Medido: cada pantalla repetía consultas a GitHub aunque ya estuviera todo leído.
import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { AddressInfo } from "node:net";

let servidor: Server;
let carpeta: string;
let pedidas: string[] = [];
let responder: (ruta: string) => { estado: number; cuerpo: unknown };
let g: typeof import("./github.js");

before(async () => {
  carpeta = mkdtempSync(join(tmpdir(), "rapidez-"));
  servidor = createServer((q, r) => {
    pedidas.push(q.url!);
    const { estado, cuerpo } = responder(q.url!);
    r.writeHead(estado, { "content-type": "application/json" }).end(JSON.stringify(cuerpo));
  }).listen(0, "127.0.0.1");
  await new Promise((ok) => servidor.once("listening", ok));
  process.env.GITHUB_API = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
  process.env.GUARDIAN_CACHE_DISCO = join(carpeta, "memoria.json");
  process.env.GITHUB_TOKEN = "ghp_deMentira";
  g = await import("./github.js");
});
after(() => {
  servidor.close();
  rmSync(carpeta, { recursive: true, force: true });
});
beforeEach(() => {
  g.vaciarCache();
  pedidas = [];
});
const respiro = () => new Promise((ok) => setTimeout(ok, 60));

test("un repositorio que GitHub no encuentra (404) no se vuelve a preguntar en cada pantalla", async () => {
  responder = () => ({ estado: 404, cuerpo: {} });
  await assert.rejects(g.pedirConCache("/repos/yo/perdido", 300), /404/);
  await assert.rejects(g.pedirConCache("/repos/yo/perdido", 300), /404/);
  assert.equal(pedidas.length, 1);
});

test("si algo que fallaba se arregla, se ve: pasado el plazo se pregunta por detrás", async () => {
  responder = () => ({ estado: 404, cuerpo: {} });
  await assert.rejects(g.pedirConCache("/repos/yo/x", 0));
  responder = () => ({ estado: 200, cuerpo: { bien: true } });
  await assert.rejects(g.pedirConCache("/repos/yo/x", 0), "da al momento lo que sabía");
  await respiro();
  assert.deepEqual(await g.pedirConCache("/repos/yo/x", 0), { bien: true });
});

test("«Actualizar» olvida también los fallos", async () => {
  responder = () => ({ estado: 404, cuerpo: {} });
  await assert.rejects(g.pedirConCache("/repos/yo/y", 300));
  g.vaciarCache();
  responder = () => ({ estado: 200, cuerpo: { bien: true } });
  assert.deepEqual(await g.pedirConCache("/repos/yo/y", 300), { bien: true });
});

test("conMemoria: vale para lo que no es GitHub (la web publicada): una vez, y lo de después por detrás", async () => {
  let veces = 0;
  const mirar = async () => ({ vez: ++veces });
  assert.deepEqual(await g.conMemoria("web:a", 0, mirar), { vez: 1 });
  assert.deepEqual(await g.conMemoria("web:a", 0, mirar), { vez: 1 }, "al momento, lo de antes");
  await respiro();
  assert.deepEqual(await g.conMemoria("web:a", 300, mirar), { vez: 2 });
});

test("la segunda vez que se mira una web no se espera a nada: ni GitHub ni la web publicada", async () => {
  const { estadoWeb } = await import("./estado.js");
  let visitas = 0;
  const web = createServer((_q, r) => { visitas++; r.end("<h1>Hola</h1>"); }).listen(0, "127.0.0.1");
  await new Promise((ok) => web.once("listening", ok));
  const b64 = (t: string) => ({ content: Buffer.from(t).toString("base64") });
  responder = (u) => {
    if (u.includes("version.json")) return { estado: 200, cuerpo: b64('{"huella":"vieja","fecha":"2026-12-01"}') };
    if (u.includes("/contents/")) return { estado: 200, cuerpo: b64("name: x") };
    if (u.includes("/runs?")) return { estado: 200, cuerpo: { workflow_runs: [{ id: 7, status: "completed", conclusion: "failure", head_branch: "main", created_at: "2026-12-20T10:00:00Z" }] } };
    if (u.includes("/jobs")) return { estado: 200, cuerpo: { jobs: [] } };
    if (u.includes("/branches/contenido")) return { estado: 404, cuerpo: {} };
    if (/\/(branches|pulls)\?/.test(u)) return { estado: 200, cuerpo: [] };
    return { estado: 200, cuerpo: { html_url: "", private: true, default_branch: "main" } };
  };
  const w = { id: "rapida", nombre: "Rápida", tipo: "cliente" as const, repo: "yo/rapida", url: `http://127.0.0.1:${(web.address() as AddressInfo).port}/` };
  try {
    await estadoWeb(w);
    await respiro();
    pedidas = [];
    visitas = 0;
    const e = await estadoWeb(w);
    assert.equal(e.publicacion?.responde, true);
    await respiro();
    assert.deepEqual([pedidas, visitas], [[], 0]);
  } finally {
    web.close();
  }
});
