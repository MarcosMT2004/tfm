// Pruebas de la mejora 6 de la ronda 6 (2026-12-16): actualizaciones de la web probadas solas.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parse } from "yaml";
import { configDependabot, flujosExtra } from "./actualizaciones.js";

test("configDependabot: siempre las acciones de GitHub; npm y Python solo si la web los usa; todo hacia main", () => {
  const solo = parse(configDependabot([".pages.yml", "build.mjs"]));
  assert.deepEqual(solo.updates.map((u: any) => u["package-ecosystem"]), ["github-actions"]);
  const todo = parse(configDependabot(["package.json", "requirements.txt", ".guardian/herramienta/package.json"]));
  assert.deepEqual(todo.updates.map((u: any) => u["package-ecosystem"]), ["github-actions", "npm", "pip"]);
  for (const u of todo.updates) {
    assert.equal(u["target-branch"], "main", "la rama principal es «contenido»: la actualización va al código");
    assert.equal(u.schedule.interval, "monthly");
    assert.deepEqual(Object.keys(u.groups), ["todo"], "una sola propuesta al mes por tipo, no veinte");
  }
});

test("flujosExtra: el informe del mes, las actualizaciones (con los ajustes de la web) y dependabot.yml", () => {
  const f = flujosExtra(["package.json"], 'env:\n  FLUJO_PUBLICAR: "publicar.yml"\n');
  assert.deepEqual([...f.keys()].sort(), [".github/dependabot.yml", ".github/workflows/actualizaciones.yml", ".github/workflows/informe-mes.yml"]);
  assert.match(f.get(".github/workflows/actualizaciones.yml")!.toString(), /FLUJO_PUBLICAR: "publicar.yml"/);
  assert.match(f.get(".github/dependabot.yml")!.toString(), /npm/);
});
