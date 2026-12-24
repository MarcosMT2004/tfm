// historial(): un paso a medias (se frenó, pero el cliente guardó otra cosa enseguida) no se cuenta como frenado.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { rmSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { crearZip } from "./zip.js";

const REPO = "prueba-medias/web";
const CACHE = "datos/cache/prueba-medias__web";

test("historial: un paso a medias (frenado, pero el cliente guardó otra cosa mientras se esperaba) sale «agrupado»", async () => {
  const resultado = (veredicto: string, borradas: string[] = []) => crearZip(new Map([["resultado.json", Buffer.from(JSON.stringify({ version: 1, web: "x", fecha: "2026-12-24T00:00:00Z", veredicto, cambios: [], nuevas: [], borradas, fotosNuevas: [], fotosBorradas: [], avisos: [], segundos: 1 }))]]));
  const casos: Record<number, { zip: Buffer; conclusion: string; masNuevo: string; sale: string }> = {
    1: { zip: resultado("frenado"), conclusion: "success", masNuevo: "success", sale: "agrupado" },
    2: { zip: resultado("publicado-con-avisos"), conclusion: "success", masNuevo: "success", sale: "agrupado" },
    3: { zip: resultado("publicado-con-avisos"), conclusion: "success", masNuevo: "skipped", sale: "publicado-con-avisos" },
    4: { zip: resultado("frenado"), conclusion: "failure", masNuevo: "skipped", sale: "frenado" },
    5: { zip: resultado("publicado", ["a.md"]), conclusion: "success", masNuevo: "success", sale: "agrupado" },
    6: { zip: resultado("publicado"), conclusion: "success", masNuevo: "no se pregunta", sale: "publicado" },
  };
  const preguntados: string[] = [];
  const server = createServer((req, res) => {
    const r = (x: unknown, estado = 200) => { res.writeHead(estado, { "Content-Type": "application/json" }); res.end(JSON.stringify(x)); };
    const u = req.url!;
    if (u.includes("/workflows/guardian.yml/runs")) return r({ workflow_runs: Object.entries(casos).map(([id, c]) => ({ id: +id, html_url: "https://github.com/x", run_started_at: "2026-12-24T00:00:00Z", head_branch: "contenido", display_title: "Update a.json (via Pages CMS)", status: "completed", conclusion: c.conclusion })) });
    let m;
    if ((m = u.match(/\/runs\/(\d+)\/artifacts$/))) return r({ artifacts: [{ id: +m[1], name: "guardian", expired: false }] });
    if ((m = u.match(/\/artifacts\/(\d+)\/zip$/))) { res.writeHead(200); return res.end(casos[+m[1]].zip); }
    if ((m = u.match(/\/runs\/(\d+)\/jobs$/))) {
      preguntados.push(m[1]);
      return r({ jobs: [{ id: 1, name: "revisar", conclusion: "success", steps: [] }, { id: 2, name: "esperar", conclusion: "success", steps: [{ name: "Hay algo más nuevo", conclusion: casos[+m[1]].masNuevo }] }] });
    }
    r({ message: "no" }, 404);
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  process.env.GITHUB_API = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  process.env.GITHUB_TOKEN = "ghp_dementira";
  rmSync(CACHE, { recursive: true, force: true });
  const { historial } = await import("./github.js");
  try {
    for (const p of await historial(REPO)) {
      assert.equal(p.estado, casos[p.id].sale, `caso ${p.id}`);
      if (p.estado === "agrupado") assert.equal(p.resultado, undefined);
    }
    assert.ok(!preguntados.includes("6"), "lo que está bien no cuesta otra pregunta a GitHub");
  } finally {
    server.close();
    rmSync(CACHE, { recursive: true, force: true });
  }
});
