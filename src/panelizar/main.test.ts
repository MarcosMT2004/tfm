import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import YAML from "yaml";
import { noVale, ponerPanel } from "./main.js";
import { igualesParaElNavegador } from "./html.js";

const web = () => {
  const d = join(mkdtempSync(join(tmpdir(), "panel-")), "web");
  mkdirSync(join(d, "img"), { recursive: true });
  mkdirSync(join(d, "blog"));
  writeFileSync(join(d, "index.html"), '<html><head><title>Bar</title></head><body><main><h1>Bar Pepe</h1><img src="img/a.jpg" alt="La barra"></main></body></html>');
  writeFileSync(join(d, "blog/uno.html"), '<html><head><title>Uno</title></head><body><main><p>Hola</p><img src="../img/a.jpg" alt="La barra"></main></body></html>');
  writeFileSync(join(d, "img/a.jpg"), "foto");
  writeFileSync(join(d, ".env"), "CLAVE=1");
  writeFileSync(join(d, "_headers"), "/*\n  X-Frame-Options: DENY\n");
  return d;
};

test("ponerPanel: la web nueva se genera sola, sale igual y lleva panel y Guardián; la vieja no se toca", () => {
  const de = web();
  const a = `${de}-con-panel`;
  const r = ponerPanel(de, a, "Bar Pepe");
  execFileSync(process.execPath, ["build.mjs"], { cwd: a });
  for (const f of ["index.html", "blog/uno.html"]) assert.ok(igualesParaElNavegador(readFileSync(join(de, f), "utf-8"), readFileSync(join(a, "dist", f), "utf-8").replace(/<script src=\/aviso\.js defer><\/script>\s*/, "")), f);
  for (const f of [".guardian.json", ".github/workflows/guardian.yml", ".guardian/version.json", "dist/_headers", "dist/img/a.jpg", "dist/aviso.js", "datos/blog-uno.json"]) assert.ok(existsSync(join(a, f)), f);
  const panel = YAML.parse(readFileSync(join(a, ".pages.yml"), "utf-8"));
  assert.deepEqual([panel.media.input, panel.media.output], ["publico/img", "img"]);
  assert.deepEqual(panel.content.map((c: any) => c.path), ["datos/index.json", "datos/blog-uno.json", "publico/aviso.json"].sort((x, y) => panel.content.findIndex((c: any) => c.path === x) - panel.content.findIndex((c: any) => c.path === y)));
  assert.equal(r.paginas.length, 2);
  assert.ok(!existsSync(join(a, "publico/.env")), "las claves de la web vieja no se publican");
  assert.ok(!existsSync(join(de, ".pages.yml")));
  assert.throws(() => ponerPanel(de, a, "Bar Pepe"), /no se pisa nada/);
});

test("noVale: dice por qué no se puede", () => {
  const de = web();
  assert.equal(noVale(de), undefined);
  writeFileSync(join(de, ".pages.yml"), "");
  assert.match(noVale(de)!, /ya tiene panel/);
  assert.match(noVale(tmpdir())!, /index\.html/);
});
