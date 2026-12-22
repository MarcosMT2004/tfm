// Ronda 5, mejora 10: las ramas que deja la app («guardian-…») se borran cuando su pull request ya está cerrada.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";

test("ramasViejas y borrarRamasViejas: solo las de la app con la pull request cerrada; nunca main, contenido ni una abierta", async () => {
  const borradas: string[] = [];
  const pedidas: string[] = [];
  const server = createServer((req, res) => {
    const r = (x: unknown, estado = 200) => { res.writeHead(estado, { "Content-Type": "application/json" }); res.end(JSON.stringify(x)); };
    const u = decodeURIComponent(req.url!);
    pedidas.push(u);
    if (req.method === "DELETE") { borradas.push(u.split("/git/refs/heads/")[1]); return r({}, 204); }
    if (u.includes("/branches")) return r([{ name: "main" }, { name: "contenido" }, { name: "guardian-actualizar" }, { name: "guardian-reglas" }, { name: "otra" }]);
    if (u.includes("head=yo:guardian-actualizar")) return r([{ state: "closed", merged_at: "2026-12-12T03:00:00Z" }]);
    if (u.includes("head=yo:guardian-reglas")) return r([{ state: "open" }]);
    r({ message: "no" }, 404);
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  process.env.GITHUB_API = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  process.env.GITHUB_TOKEN = "ghp_dementira";
  const { ramasViejas, borrarRamasViejas, pedirConCache } = await import("./github.js");
  try {
    assert.deepEqual(await ramasViejas("yo/web"), ["guardian-actualizar"]);
    assert.deepEqual(await borrarRamasViejas("yo/web"), ["guardian-actualizar"]);
    assert.deepEqual(borradas, ["guardian-actualizar"]);
    // 22-12: borrar tardaba de 5 a 10 s porque se olvidaba lo leído de TODAS las webs. Solo se olvida esta
    await pedirConCache("/repos/yo/tranquila/branches");
    await borrarRamasViejas("yo/web");
    pedidas.length = 0;
    await pedirConCache("/repos/yo/tranquila/branches");
    assert.deepEqual(pedidas, [], "lo de las otras webs sigue guardado");
    await ramasViejas("yo/web");
    assert.ok(pedidas.length > 0, "lo de esta se vuelve a leer");
  } finally {
    server.close();
  }
});
