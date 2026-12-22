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
