// 22-12: ¿está ya hecha la propuesta de actualizar el Guardián? Entonces Pendiente lleva a aceptarla.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";

test("propuestaAbierta: solo la que sigue abierta en esa rama y lleva ya la versión de hoy", async () => {
  const pr = (ref: string, body: string, n: number) => ({ head: { ref }, body, html_url: `https://github.com/yo/w/pull/${n}` });
  let prs = [pr("otra", "`abc123`", 1), pr("guardian-actualizar", "`abc123` (hoy)", 2)];
  const server = createServer((_q, res) => { res.writeHead(200, { "Content-Type": "application/json" }); res.end(JSON.stringify(prs)); });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  process.env.GITHUB_API = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  process.env.GITHUB_TOKEN = "ghp_dementira";
  const { propuestaAbierta } = await import("./github.js");
  try {
    assert.equal(await propuestaAbierta("yo/con", "guardian-actualizar", "abc123"), "https://github.com/yo/w/pull/2");
    prs = [pr("guardian-actualizar", "`vieja`", 3)]; // de una versión anterior: hay que volver a proponer
    assert.equal(await propuestaAbierta("yo/vieja", "guardian-actualizar", "abc123"), undefined);
  } finally {
    server.close();
  }
});

test("propuestaAbierta: si GitHub ya no deja aceptarla (se aceptó otra que toca lo mismo), hay que prepararla otra vez", async () => {
  const antes = globalThis.fetch;
  globalThis.fetch = (async (u: string) => {
    const x = String(u).includes("/pulls/3") ? { mergeable: false } : [{ number: 3, head: { ref: "guardian-reglas" }, body: "", html_url: "https://github.com/yo/choque/pull/3" }];
    return new Response(JSON.stringify(x), { status: 200 });
  }) as typeof fetch;
  const { propuestaAbierta } = await import("./github.js");
  try {
    assert.equal(await propuestaAbierta("yo/choque", "guardian-reglas", ""), undefined);
  } finally {
    globalThis.fetch = antes;
  }
});
