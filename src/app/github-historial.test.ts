// Prueba de historial() contra un GitHub de mentira: qué estado se le pone a cada ejecución del Guardián.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { existsSync, rmSync } from "node:fs";
import type { AddressInfo } from "node:net";

const REPO = "prueba-historial/web";
const CACHE = "datos/cache/prueba-historial__web";

test("historial: un guardado que se revisó junto con el siguiente sale «agrupado», y si GitHub falla no se da por leído", async () => {
  let fallar = true;
  const server = createServer((req, res) => {
    const r = (x: unknown, estado = 200) => { res.writeHead(estado, { "Content-Type": "application/json" }); res.end(JSON.stringify(x)); };
    const u = req.url!;
    const run = (id: number) => ({ id, html_url: `https://github.com/${REPO}/actions/runs/${id}`, run_started_at: "2026-12-12T00:00:00Z", head_branch: "contenido", display_title: "Update datos/inicio.json (via Pages CMS)", status: "completed", conclusion: "success" });
    if (u.includes("/workflows/guardian.yml/runs")) return r({ workflow_runs: [run(2), run(1)] });
    if (u.endsWith("/runs/1/artifacts") || u.endsWith("/runs/2/artifacts")) return r({ artifacts: [] });
    // la 1: el Guardián esperó, vio un guardado más nuevo y no revisó
    if (u.endsWith("/runs/1/jobs")) return r({ jobs: [{ id: 11, name: "esperar", conclusion: "success" }, { id: 12, name: "revisar", conclusion: "skipped" }] });
    // la 2: GitHub falla la primera vez
    if (u.endsWith("/runs/2/jobs")) return fallar ? r({ message: "mal" }, 502) : r({ jobs: [{ id: 21, name: "revisar", conclusion: "success" }] });
    if (u.endsWith("/jobs/21/logs")) { res.writeHead(200); return res.end("sin aviso"); }
    r({ message: "no" }, 404);
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  process.env.GITHUB_API = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  process.env.GITHUB_TOKEN = "ghp_dementira";
  rmSync(CACHE, { recursive: true, force: true });
  const { historial, vaciarCache } = await import("./github.js");
  try {
    const [dos, uno] = await historial(REPO);
    assert.equal(uno.estado, "agrupado");
    assert.equal(dos.sinAviso, "error");
    assert.equal(existsSync(`${CACHE}/2.json`), false, "lo que falló no se guarda: se vuelve a intentar");
    fallar = false;
    vaciarCache();
    const [dosOtraVez] = await historial(REPO);
    assert.equal(dosOtraVez.sinAviso, "no-guardado");
  } finally {
    server.close();
    rmSync(CACHE, { recursive: true, force: true });
  }
});
