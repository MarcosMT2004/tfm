// 24-12: ver y aceptar las propuestas desde la app, sin entrar en GitHub.
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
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

// Revisión del 24-12
test("leerPropuesta: recién hecha o recién cambiada, se espera a que GitHub empiece a probarla", async () => {
  const con = async (x: object, runs: object[] = []) => {
    dice = { "GET /repos/yo/h/pulls/7": pr("yo/h", x), "GET /repos/yo/h/actions/runs": { workflow_runs: runs } };
    return (await leerPropuesta("yo/h", 7)).como;
  };
  const ahora = new Date().toISOString();
  assert.equal(await con({ updated_at: ahora }), "comprobando", "salía «lista» y se podía aceptar sin probar");
  assert.equal(await con({ updated_at: ahora, base: { ref: "contenido" } }), "lista", "a «contenido» la revisa el Guardián después");
  assert.equal(await con({ updated_at: "2026-12-23T20:00:00Z" }), "lista");
  // si la prueba ni llega a arrancar o alguien la para, no está probada
  for (const conclusion of ["startup_failure", "cancelled", "action_required"]) assert.equal(await con({}, [{ workflow_id: 1, status: "completed", conclusion }]), "falla", conclusion);
  for (const conclusion of ["skipped", "neutral"]) assert.equal(await con({}, [{ workflow_id: 1, status: "completed", conclusion }]), "lista", conclusion);
});

test("la propuesta enseña todo lo que toca: más de 100 archivos, y los datos que cambian sin ser un campo del panel", async () => {
  const { paginaPropuesta } = await import("./paginas/propuesta.js");
  const f = (n: number) => ({ filename: `.guardian/herramienta/src/a${n}.ts` });
  const b64 = (t: string) => ({ content: Buffer.from(t).toString("base64"), encoding: "base64" });
  const PANEL = "content:\n  - { name: a, label: Uno, type: file, path: datos/a.json, fields: [{ name: t, label: Título, type: string }] }\n";
  dice = {
    "GET /repos/yo/i/pulls/7/files?per_page=100&page=1": Array.from({ length: 100 }, (_, i) => f(i)),
    "GET /repos/yo/i/pulls/7/files?per_page=100&page=2": [f(100), { filename: "datos/a.json" }, { filename: "datos/oculto.json" }],
    "GET /repos/yo/i/pulls/7": pr("yo/i"), "GET /repos/yo/i/actions/runs": { workflow_runs: [] },
    "GET /repos/yo/i/contents/.pages.yml": b64(PANEL),
    "GET /repos/yo/i/contents/datos/a.json?ref=main": b64('{"t":"Antes"}'), "GET /repos/yo/i/contents/datos/a.json?ref=abc": b64('{"t":"Después"}'),
    "GET /repos/yo/i/contents/datos/oculto.json": b64('{"x":1}'),
  };
  const { html } = (await paginaPropuesta({ id: "i", nombre: "I", tipo: "cliente", repo: "yo/i" }, 7))!;
  assert.match(html, /101 archivos/);
  assert.match(html, /<strong>«Después»<\/strong>/);
  assert.match(html, /datos\/oculto\.json/, "no se veía en ningún sitio");
  assert.doesNotMatch(html, /<code>datos\/a\.json/, "ese ya se cuenta campo a campo");
});

test("aceptar: si después GitHub se corta, no se dice que ha fallado", async () => {
  const { aceptarUna } = await import("./paginas/propuesta.js");
  let leida = 0;
  dice = { get "GET /repos/yo/j/pulls/7"() { return leida++ ? new Response("", { status: 503 }) : pr("yo/j"); }, "PUT /repos/yo/j/pulls/7/merge": { merged: true }, "GET /repos/yo/j/actions/runs": { workflow_runs: [] } };
  const r = (await aceptarUna({ id: "j", nombre: "J", tipo: "cliente", repo: "yo/j" }, 7, "abc"))!;
  assert.equal(r.estado, undefined);
  assert.match(r.html, /Aceptada/);
});

test("recargar después de aceptar no lleva a «Esta página no existe» (la pantalla que se pone al día sola lo hacía a los 20 segundos)", async () => {
  const { RUTAS } = await import("./rutas.js");
  const ir = (de: string) => { const r = RUTAS.find((x) => x.metodo === "GET" && x.patron.test(de)); return r?.contestar({ p: { ...de.match(r.patron)!.groups }, v: {}, url: new URL(`http://localhost${de}`), req: {} as any }); };
  assert.deepEqual(ir("/propuestas/aceptar"), { redirigir: "/propuestas" });
  assert.deepEqual(ir("/web/a/propuesta/7/aceptar"), { redirigir: "/web/a/propuesta/7" });
  assert.deepEqual(ir("/web/a/propuesta/7/descartar"), { redirigir: "/web/a/propuesta/7" });
});

test("reglas y Guardián, en una sola propuesta: lleva las dos cosas y no pisa lo demás del panel", async () => {
  const { prepararPropuesta } = await import("./paginas/guardian.js");
  const resultados = mkdtempSync(join(tmpdir(), "resultados-"));
  mkdirSync(join(resultados, "instalar/.github/workflows"), { recursive: true });
  writeFileSync(join(resultados, "instalar/.guardian.json"), "{}");
  writeFileSync(join(resultados, "instalar/.pages.yml"), "content: [] # el de la copia, que no toca\n");
  writeFileSync(join(resultados, "instalar/.github/workflows/guardian.yml"), 'env:\n  FLUJO_PUBLICAR: "publicar.yml"\n');
  mandado = [];
  dice = {
    "GET /repos/yo/k/contents/.pages.yml": { content: Buffer.from("content: []\n").toString("base64") }, "GET /repos/yo/k/contents/?ref=main": [{ type: "file", name: "package.json" }],
    "GET /repos/yo/k/git/ref/heads/main": { object: { sha: "base" } }, "GET /repos/yo/k/git/commits/base": { tree: { sha: "t0" } }, "GET /repos/yo/k/git/trees/t0": { tree: [] },
    "POST /repos/yo/k/git/blobs": { sha: "b" }, "POST /repos/yo/k/git/trees": { sha: "t1" }, "POST /repos/yo/k/git/commits": { sha: "c1" }, "POST /repos/yo/k/git/refs": {}, "POST /repos/yo/k/pulls": { html_url: "https://github.com/yo/k/pull/1" },
  };
  const w = { id: "k", nombre: "K", tipo: "cliente" as const, repo: "yo/k", resultados };
  await prepararPropuesta(w, { web: w, instalar: true, repo: { guardianInstalado: false } } as any, { panel: "content: [] # con reglas\n", cuantas: 1, lista: ["- Una regla", "", "<details><summary>Campo a campo</summary>"] });
  const de = (que: string) => mandado.find((m) => m.que === `POST /repos/yo/k/${que}`)!.cuerpo;
  const archivos = new Map<string, string>(de("git/trees").tree.map((x: any) => [x.path, x.content]));
  assert.match(archivos.get(".pages.yml")!, /# con reglas/);
  for (const f of [".guardian.json", ".guardian/version.json", ".guardian/herramienta/src/guardian/main.ts", ".github/workflows/deshacer.yml", ".github/workflows/informe-mes.yml"]) assert.ok(archivos.has(f), f);
  assert.match(archivos.get(".github/workflows/mi-cambio.yml")!, /FLUJO_PUBLICAR: "publicar\.yml"/);
  assert.ok(![...archivos.keys()].some((f) => /token|^datos|\.env/.test(f)));
  assert.equal(de("pulls").head, "guardian-instalar");
  assert.match(de("pulls").title, /1 regla$/);
});
