// 24-12: añadir webs eligiéndolas de una lista.
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.GITHUB_TOKEN = "ghp_dementira";
process.env.GUARDIAN_CACHE_DISCO = join(mkdtempSync(join(tmpdir(), "repos-")), "cache.json");
const deVerdad = globalThis.fetch;
const conPanel = ["yo/bar", "yo/taller"];
globalThis.fetch = (async (u: any) => {
  const que = String(u).replace("https://api.github.com", "");
  if (que.startsWith("/user/repos")) return new Response(JSON.stringify(["yo/bar", "yo/taller", "yo/apuntes", "yo/vieja"].map((full_name) => ({ full_name, default_branch: "contenido", archived: full_name === "yo/vieja", homepage: "" }))));
  const repo = que.match(/^\/repos\/([^/]+\/[^/]+)\/contents\/\.pages\.yml/)?.[1];
  return repo && conPanel.includes(repo) ? new Response(JSON.stringify({ content: Buffer.from("content: []").toString("base64") })) : new Response("{}", { status: 404 });
}) as typeof fetch;
after(() => void (globalThis.fetch = deVerdad));
const { nombreBonito, repositoriosPorAnadir } = await import("./repositorios.js");

test("repositoriosPorAnadir: los que tienen panel y no están ya en la app; los demás solo se cuentan", async () => {
  assert.deepEqual(await repositoriosPorAnadir(["Yo/Bar"]), { conPanel: [{ repo: "yo/taller", nombre: "Taller" }], sinPanel: 1 });
});

test("nombreBonito: del nombre del repositorio al de la web", () => {
  assert.deepEqual(["WebVictorCorts", "web-bar-manolo", "taller_ana", "3d"].map(nombreBonito), ["Victor Corts", "Bar Manolo", "Taller Ana", "3d"]);
});
