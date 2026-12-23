// Tercera revisión del código (23-12-2026): GitHub deja leer la web, pero no su historial (al token le falta el permiso
// «Actions» o hay un corte). La app decía «Guardián activo» y el informe del cliente, «No has hecho cambios este mes».
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer, type ServerResponse } from "node:http";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { AddressInfo } from "node:net";
import type { Web } from "./registro.js";

const json = (r: ServerResponse, x: unknown, estado = 200) => r.writeHead(estado, { "Content-Type": "application/json" }).end(JSON.stringify(x));
let historialEstado = 403;
const s = createServer((q, r) => {
  const u = q.url!;
  if (u.includes("guardian.yml/runs")) return json(r, { workflow_runs: [] }, historialEstado);
  if (/^\/repos\/yo\/[\w-]+$/.test(u)) return json(r, { html_url: "https://github.com/yo/w", private: true, default_branch: "contenido" });
  if (u.includes("/contents/.github/workflows/guardian.yml")) return json(r, { content: Buffer.from("name: Guardián").toString("base64"), encoding: "base64" });
  if (u.endsWith("/branches/contenido")) return json(r, { commit: { sha: "a", commit: { message: "x", committer: { date: "2026-12-01T10:00:00Z" } } } });
  json(r, {}, 404);
}).listen(0, "127.0.0.1");
await new Promise((ok) => s.once("listening", ok));
s.unref();
const carpeta = mkdtempSync(join(tmpdir(), "a-medias-"));
process.env.GITHUB_API = `http://127.0.0.1:${(s.address() as AddressInfo).port}`;
process.env.GITHUB_TOKEN = "ghp_dementira";
process.env.GUARDIAN_CACHE_DISCO = join(carpeta, "memoria.json");
const { estadoWeb } = await import("./estado.js");
const { mensualWeb, informeMensualPdf } = await import("./paginas/informe-mes.js");
const { resumenWeb } = await import("./paginas/resumen.js");
const web = (id: string, mas: Partial<Web> = {}): Web => ({ id, nombre: "Web de Ana", tipo: "cliente", repo: `yo/${id}`, ...mas });

test("si no se puede leer el historial, no se dice que el Guardián está activo ni que todo está en orden", async () => {
  const e = await estadoWeb(web("sin-historial"));
  assert.equal(e.repo?.guardianInstalado, true);
  assert.equal(e.frase, "No se pudo leer el historial");
  assert.equal(e.tono, "neutro");
  const ficha = await resumenWeb(web("sin-historial"));
  assert.doesNotMatch(ficha, /Todo en orden|todavía no ha cambiado nada/);
  assert.match(ficha, /falta un permiso/, "la ficha dice por qué");
});

test("el informe del mes no le dice al cliente que no ha cambiado nada si no se ha podido mirar", async () => {
  const pagina = await mensualWeb(web("sin-historial"));
  assert.doesNotMatch(pagina, /No has hecho cambios/);
  assert.match(pagina, /No se puede hacer el informe/);
  assert.doesNotMatch(pagina, /Descargar el PDF/);
  await assert.rejects(informeMensualPdf(web("sin-historial")), /historial/);
});

test("un .guardian.json mal escrito en este ordenador no se cuenta como un fallo de GitHub", async () => {
  historialEstado = 200;
  const config = join(carpeta, "rota.json");
  writeFileSync(config, "{ salida: ");
  const e = await estadoWeb(web("config-rota", { config, url: "http://127.0.0.1:1/" }));
  assert.equal(e.errorGitHub, undefined);
  assert.equal(e.frase, "Guardián activo");
});
