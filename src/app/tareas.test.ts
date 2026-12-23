// Tercera revisión del código (23-12-2026): si no se podía guardar una tarea ya acabada, se cerraba la app entera.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.chdir(mkdtempSync(join(tmpdir(), "tareas-"))); // las tareas se guardan en «datos/tareas» de la carpeta actual
const { lanzar } = await import("./tareas.js");

test("una tarea que no se puede guardar acaba igual, sin cerrar la app", async () => {
  const t = lanzar({ titulo: "Prueba", webId: "x", pasos: [{ titulo: "Nada", orden: process.execPath, args: ["-e", ""] }] });
  rmSync(join("datos/tareas", `${t.id}.json`));
  mkdirSync(join("datos/tareas", `${t.id}.json`)); // con una carpeta en su sitio, guardar el archivo falla
  while (t.estado === "en-curso") await new Promise((r) => setTimeout(r, 20));
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(t.estado, "bien");
});
