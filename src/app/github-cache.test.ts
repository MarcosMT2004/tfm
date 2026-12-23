// Mejora 1 de la ronda 5: las pantallas salen al instante con lo último que se sabe, y lo nuevo se pide por detrás.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { rmSync } from "node:fs";
import type { AddressInfo } from "node:net";

test("pedirConCache: pasado el tiempo, da al momento lo que ya sabía y lo pone al día por detrás", async () => {
  let version = 1;
  let pedidas = 0;
  const server = createServer((_req, res) => {
    pedidas++;
    const v = version;
    setTimeout(() => { res.writeHead(200, { "Content-Type": "application/json" }); res.end(JSON.stringify({ v })); }, 300); // GitHub tarda
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  process.env.GITHUB_API = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  process.env.GITHUB_TOKEN = "ghp_dementira";
  process.env.GUARDIAN_CACHE_DISCO = "datos/cache/prueba-memoria.json";
  const { pedirConCache, edadDeLoServido, vaciarCache } = await import("./github.js");
  try {
    assert.deepEqual(await pedirConCache("/algo", 0.05), { v: 1 });
    version = 2;
    await new Promise((ok) => setTimeout(ok, 100)); // ya ha caducado
    const t0 = Date.now();
    assert.deepEqual(await pedirConCache("/algo", 0.05), { v: 1 }, "lo de antes, sin esperar");
    assert.ok(Date.now() - t0 < 100, "al momento");
    assert.ok(edadDeLoServido() >= 0.1, "y se sabe de cuándo es");
    await new Promise((ok) => setTimeout(ok, 400)); // se ha puesto al día por detrás
    assert.deepEqual(await pedirConCache("/algo", 60), { v: 2 });
    assert.equal(pedidas, 2);
    // «Actualizar» sí espera a lo nuevo
    version = 3;
    vaciarCache();
    assert.deepEqual(await pedirConCache("/algo", 60), { v: 3 });
  } finally {
    server.close();
    rmSync("datos/cache/prueba-memoria.json", { force: true });
  }
});

test("modo sin internet: da lo guardado aunque sea viejo y no llama nunca a GitHub", async () => {
  const { pedirConCache, modoSinInternet } = await import("./github.js");
  let llamadas = 0;
  const f0 = globalThis.fetch;
  globalThis.fetch = (async () => { llamadas++; throw new Error("no debería llamar"); }) as any;
  try {
    // lo de la prueba anterior sigue guardado (/algo, versión 3)
    modoSinInternet(true);
    assert.deepEqual(await pedirConCache("/algo", 0), { v: 3 });
    await assert.rejects(pedirConCache("/nunca-visto"), /sin internet/);
    assert.equal(llamadas, 0);
  } finally {
    modoSinInternet(false);
    globalThis.fetch = f0;
  }
});

test("releer: al volver de GitHub se espera a lo nuevo; si GitHub se corta, vale lo de antes; y sin internet no se llama", async () => {
  const { pedirConCache, releer, modoSinInternet } = await import("./github.js");
  const f0 = globalThis.fetch;
  let rama = "main", falla = false, llamadas = 0;
  globalThis.fetch = (async () => {
    llamadas++;
    if (falla) throw new Error("corte");
    return new Response(JSON.stringify({ rama }), { status: 200 });
  }) as typeof fetch;
  try {
    const leer = () => pedirConCache("/repos/marcos/taller", 300);
    assert.deepEqual(await leer(), { rama: "main" });
    rama = "contenido";
    assert.deepEqual(await leer(), { rama: "main" }, "sin releer, lo guardado");
    releer("marcos/taller");
    assert.deepEqual(await leer(), { rama: "contenido" });
    falla = true;
    releer("marcos/taller");
    assert.deepEqual(await leer(), { rama: "contenido" });
    const n = llamadas;
    modoSinInternet(true);
    releer("marcos/taller");
    assert.deepEqual(await leer(), { rama: "contenido" });
    assert.equal(llamadas, n);
  } finally {
    modoSinInternet(false);
    globalThis.fetch = f0;
  }
});
