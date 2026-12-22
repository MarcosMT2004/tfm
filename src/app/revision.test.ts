// La pantalla de la revisión semanal (ronda 13). Lo que se mira y se decide se prueba en src/revision/.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { existsSync } from "node:fs";

process.env.GITHUB_API = "http://127.0.0.1:9";
process.env.GITHUB_TOKEN = "ghp_sinconexion";

test("se abre sin haber hecho ninguna, y no se apunta nada de una web que no existe", async () => {
  const { crearServidor } = await import("./servidor.js");
  const s = crearServidor().listen(0, "127.0.0.1");
  await new Promise((ok) => s.once("listening", ok));
  const base = `http://127.0.0.1:${(s.address() as AddressInfo).port}/herramientas/revision`;
  try {
    const r = await fetch(base);
    assert.equal(r.status, 200);
    assert.match(await r.text(), /Revisar ahora/);
    const habia = existsSync("datos/revision-callados.json");
    await fetch(`${base}/no-existe/callar`, { method: "POST", body: new URLSearchParams({ clave: "x" }), redirect: "manual" });
    assert.equal(existsSync("datos/revision-callados.json"), habia);
  } finally {
    s.close();
  }
});

test("adjunto: un nombre con tildes llega bien al navegador", async () => {
  const { adjunto } = await import("./servidor.js");
  assert.equal(adjunto("Revisión 2026.md"), "attachment; filename=\"Revision 2026.md\"; filename*=UTF-8''Revisi%C3%B3n%202026.md");
});

test("lo que falta del cliente: se añade, se marca lo que llega y el mensaje cambia", async () => {
  const { mkdtempSync, readFileSync } = await import("node:fs");
  const { join } = await import("node:path");
  process.env.MATERIAL = join(mkdtempSync(join((await import("node:os")).tmpdir(), "mat-")), "material.json");
  const { anadirMaterial, cambiarMaterial, paginaMaterial } = await import("./paginas/material.js");
  anadirMaterial({ nombre: "Bar <Olmo>", tipo: "Restaurante" });
  assert.ok(paginaMaterial().includes("Bar &lt;Olmo&gt;"));
  const id = JSON.parse(readFileSync(process.env.MATERIAL, "utf-8"))[0].id;
  cambiarMaterial(id, "pedido", {});
  cambiarMaterial(id, "cosa", { i: "0" });
  cambiarMaterial(id, "cosa", { i: "otra", otra: "Fotos de la terraza" });
  const h = paginaMaterial();
  assert.match(h, /Pedido hoy/);
  assert.match(h, /Gracias por lo que me has mandado[^]*- Fotos de la terraza/);
  assert.equal(cambiarMaterial(id, "quitar", {}), "/herramientas/material");
  assert.deepEqual(JSON.parse(readFileSync(process.env.MATERIAL, "utf-8")), []);
});
