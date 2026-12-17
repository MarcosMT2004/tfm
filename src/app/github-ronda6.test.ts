// Ronda 6 (2026-12-16), lo que la app pide a GitHub: vigilar al vigilante y cambios delicados.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { IncomingMessage, ServerResponse } from "node:http";

// un solo GitHub de mentira para todo el archivo (github.ts lee la dirección una vez, al cargarse)
let responder: (req: IncomingMessage, res: ServerResponse) => void = (_q, r) => r.writeHead(404).end("{}");
const server = createServer((q, r) => responder(q, r));
const listo = new Promise<void>((ok) =>
  server.listen(0, "127.0.0.1", () => {
    process.env.GITHUB_API = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    process.env.GITHUB_TOKEN = "ghp_dementira";
    process.env.GUARDIAN_REPO_VIGILANCIA = "prueba-ronda6/tfm";
    // caché en una carpeta nueva cada vez: si no, la segunda pasada no pregunta y no ve la cabecera
    process.env.GUARDIAN_CACHE_DISCO = join(mkdtempSync(join(tmpdir(), "ronda6-")), "cache.json");
    ok();
  }),
);
server.unref();

test("problemasDeLaVigilancia: flujo apagado por GitHub y token que caduca (leído de la cabecera)", async () => {
  await listo;
  const caduca = new Date(Date.now() + 5 * 86_400_000).toISOString().replace("T", " ").replace(/\.\d+Z$/, " UTC");
  responder = (req, res) => {
    const u = req.url!;
    res.setHeader("github-authentication-token-expiration", caduca);
    if (u.startsWith("/repos/prueba-ronda6/tfm/actions/workflows/vigilar.yml/runs")) return res.end(JSON.stringify({ workflow_runs: [] }));
    if (u.startsWith("/repos/prueba-ronda6/tfm/actions/workflows/vigilar.yml")) return res.end(JSON.stringify({ state: "disabled_inactivity", html_url: "https://github.com/prueba-ronda6/tfm/actions/workflows/vigilar.yml" }));
    res.writeHead(404).end("{}");
  };
  const { problemasDeLaVigilancia, caducidadDelToken } = await import("./github.js");
  const ps = await problemasDeLaVigilancia();
  assert.ok(caducidadDelToken(), "la app ha leído cuándo caduca el token");
  assert.match(ps[0].que, /GitHub ha apagado la vigilancia diaria porque el repositorio lleva 60 días sin cambios/);
  assert.equal(ps[0].enlace, "https://github.com/prueba-ronda6/tfm/actions/workflows/vigilar.yml");
  assert.match(ps[1].que, /Tu token de GitHub caduca en 5 días/);
});
