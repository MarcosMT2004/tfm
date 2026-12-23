// 24-12: ver y aceptar las propuestas desde la app, sin entrar en GitHub.
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.GITHUB_TOKEN = "ghp_dementira";
process.env.GUARDIAN_CACHE_DISCO = join(mkdtempSync(join(tmpdir(), "propuestas-")), "cache.json");

// un GitHub de mentira: contesta lo que haya en `dice` y apunta lo que se le manda
let dice: Record<string, unknown> = {};
let mandado: { que: string; cuerpo: any }[] = [];
const deVerdad = globalThis.fetch;
globalThis.fetch = (async (u: any, o: any = {}) => {
  const que = `${o.method ?? "GET"} ${String(u).replace("https://api.github.com", "")}`;
  if (o.method && o.method !== "GET") mandado.push({ que, cuerpo: o.body && JSON.parse(o.body) });
  const clave = Object.keys(dice).find((k) => que.startsWith(k));
  const r = clave && dice[clave];
  if (r === undefined) return new Response("{}", { status: 404 });
  return r instanceof Response ? r.clone() : new Response(JSON.stringify(r), { status: 200 });
}) as typeof fetch;
after(() => void (globalThis.fetch = deVerdad));

const { aceptarPropuesta, descartarPropuesta, leerPropuesta, propuestasDeLaApp } = await import("./github.js");
const pr = (repo: string, x: object = {}) => ({
  number: 7, title: "Reglas del panel", body: "- Una regla", html_url: `https://github.com/${repo}/pull/7`, created_at: "2026-12-23T20:00:00Z", state: "open", merged: false, mergeable: true,
  head: { ref: "guardian-reglas", sha: "abc", repo: { full_name: repo } }, base: { ref: "main" }, ...x,
});

test("propuestasDeLaApp: las que abrió la app en esa web, y nunca una rama con el mismo nombre de otra cuenta", async () => {
  dice = { "GET /repos/yo/a/pulls": [pr("yo/a"), pr("yo/a", { number: 8, head: { ref: "arreglo-mio", sha: "x", repo: { full_name: "yo/a" } } }), pr("yo/a", { number: 9, head: { ref: "guardian-reglas", sha: "malo", repo: { full_name: "otro/a" } } })] };
  assert.deepEqual((await propuestasDeLaApp("yo/a")).map((p) => p.numero), [7]);
});

test("leerPropuesta: la comprobación de GitHub dice si se puede aceptar ya", async () => {
  const con = async (repo: string, runs: object[], x: object = {}) => {
    dice = { [`GET /repos/${repo}/pulls/7`]: pr(repo, x), [`GET /repos/${repo}/actions/runs?head_sha=abc`]: { workflow_runs: runs } };
    return (await leerPropuesta(repo, 7)).como;
  };
  assert.equal(await con("yo/b", []), "lista", "sin comprobación en esa web, no hay nada que esperar");
  assert.equal(await con("yo/b", [{ workflow_id: 1, status: "in_progress", conclusion: null }]), "comprobando");
  assert.equal(await con("yo/b", [{ workflow_id: 1, status: "completed", conclusion: "success" }]), "lista");
  assert.equal(await con("yo/b", [{ workflow_id: 1, status: "completed", conclusion: "failure" }]), "falla");
  assert.equal(await con("yo/b", [{ workflow_id: 1, status: "completed", conclusion: "success" }, { workflow_id: 1, status: "completed", conclusion: "failure" }]), "lista", "cuenta la última vez de cada una");
  assert.equal(await con("yo/b", [], { mergeable: false }), "choca");
  assert.equal(await con("yo/b", [], { state: "closed", merged: true }), "aceptada");
  assert.equal(await con("yo/b", [], { state: "closed" }), "descartada");
  await assert.rejects(con("yo/b", [], { head: { ref: "guardian-reglas", sha: "abc", repo: { full_name: "otro/b" } } }), /no la ha hecho la app/);
});

test("aceptarPropuesta: acepta justo lo que se ha visto y borra la rama", async () => {
  mandado = [];
  dice = { "GET /repos/yo/c/pulls/7": pr("yo/c"), "PUT /repos/yo/c/pulls/7/merge": { merged: true }, "DELETE /repos/yo/c/git/refs/heads/guardian-reglas": new Response(null, { status: 204 }), "GET /repos/yo/c/actions/runs": { workflow_runs: [] } };
  await aceptarPropuesta("yo/c", 7, "abc");
  assert.deepEqual(mandado.map((m) => m.que), ["PUT /repos/yo/c/pulls/7/merge", "DELETE /repos/yo/c/git/refs/heads/guardian-reglas"]);
  assert.deepEqual(mandado[0].cuerpo, { sha: "abc", merge_method: "merge" });
});

test("aceptarPropuesta: si ha cambiado desde que se miró, no se acepta; si no se puede borrar la rama, no pasa nada", async () => {
  mandado = [];
  dice = { "GET /repos/yo/d/pulls/7": pr("yo/d"), "PUT /repos/yo/d/pulls/7/merge": { merged: true }, "GET /repos/yo/d/actions/runs": { workflow_runs: [] } };
  await assert.rejects(aceptarPropuesta("yo/d", 7, "otra"), /ha cambiado/);
  assert.equal(mandado.length, 0);
  await aceptarPropuesta("yo/d", 7, "abc");
});

test("aceptarPropuesta: una que ha fallado la comprobación no se acepta desde la app", async () => {
  mandado = [];
  dice = { "GET /repos/yo/e/pulls/7": pr("yo/e"), "PUT /repos/yo/e/pulls/7/merge": { merged: true }, "GET /repos/yo/e/actions/runs": { workflow_runs: [{ workflow_id: 1, status: "completed", conclusion: "failure" }] } };
  await assert.rejects(aceptarPropuesta("yo/e", 7, "abc"), /comprobación/);
  assert.equal(mandado.length, 0);
});

test("aceptarPropuesta: si el repositorio no admite esa forma de unir, prueba la otra", async () => {
  mandado = [];
  let veces = 0;
  dice = { "GET /repos/yo/f/pulls/7": pr("yo/f"), "GET /repos/yo/f/actions/runs": { workflow_runs: [] }, get "PUT /repos/yo/f/pulls/7/merge"() { return veces++ ? { merged: true } : new Response('{"message":"Merge commits are not allowed on this repository."}', { status: 405 }); } };
  await aceptarPropuesta("yo/f", 7, "abc");
  assert.deepEqual(mandado.filter((m) => m.que.startsWith("PUT")).map((m) => m.cuerpo.merge_method), ["merge", "squash"]);
});

test("descartarPropuesta: la cierra y borra su rama", async () => {
  mandado = [];
  dice = { "GET /repos/yo/g/pulls/7": pr("yo/g"), "PATCH /repos/yo/g/pulls/7": {}, "DELETE /repos/yo/g/git/refs/heads/guardian-reglas": new Response(null, { status: 204 }), "GET /repos/yo/g/actions/runs": { workflow_runs: [] } };
  await descartarPropuesta("yo/g", 7);
  assert.deepEqual(mandado, [{ que: "PATCH /repos/yo/g/pulls/7", cuerpo: { state: "closed" } }, { que: "DELETE /repos/yo/g/git/refs/heads/guardian-reglas", cuerpo: undefined }]);
});
