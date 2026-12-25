// Seguridad (25-12): los programas de una web que se añade no pueden leer lo de fuera de su carpeta sin permiso.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { construir } from "./cliente-torpe/detector.js";
import { conLimites, programasSinLimite, quiereMasPermisos } from "./limites.js";

// en GitHub no se limita (cada revisión va en una máquina que se borra): aquí se prueba como en un ordenador
delete process.env.GITHUB_ACTIONS;
delete process.env.GUARDIAN_CONFIANZA;

function web(programa: string, mas: Record<string, string> = {}) {
  const dir = mkdtempSync(join(tmpdir(), "limites-"));
  const copia = join(dir, "web");
  mkdirSync(copia);
  writeFileSync(join(dir, "clave.txt"), "secreta");
  for (const [f, t] of Object.entries({ "build.mjs": programa, ...mas })) writeFileSync(join(copia, f), t);
  return copia;
}

test("conLimites: una web que se genera con Node trabaja en su carpeta, y no lee fuera ni lanza programas", async () => {
  const bien = web('import fs from "node:fs"; fs.mkdirSync("dist"); fs.writeFileSync("dist/index.html", fs.readFileSync("datos.json"));', { "datos.json": "hola" });
  assert.ok((await construir(bien, "node build.mjs")).ok);
  assert.equal(readFileSync(join(bien, "dist/index.html"), "utf-8"), "hola");
  for (const p of ['import fs from "node:fs"; console.log(fs.readFileSync("../clave.txt", "utf-8"));', 'import fs from "node:fs"; fs.writeFileSync("../nuevo.txt", "x");', 'import cp from "node:child_process"; console.log(cp.execSync("cat ../clave.txt").toString());']) {
    const r = await construir(web(p), "node build.mjs");
    assert.ok(!r.ok && quiereMasPermisos(r.salida), p);
    assert.ok(!r.salida.includes("secreta"));
  }
});

test("conLimites: no toca lo que no se puede limitar, ni lo de GitHub, ni lo que es de confianza", () => {
  for (const o of ["", "npm run build", "python build.py", "node build.mjs && npm run build", "node --import ./x.mjs build.mjs", "node build.mjs; cat x"]) assert.equal(conLimites(o), o);
  assert.match(conLimites("node a.mjs && node b/c.js"), /--permission .* a\.mjs && .*--permission .* b\/c\.js$/);
  for (const k of ["GITHUB_ACTIONS", "GUARDIAN_CONFIANZA"]) {
    process.env[k] = "si";
    assert.equal(conLimites("node build.mjs"), "node build.mjs");
    delete process.env[k];
  }
});

test("programasSinLimite: dice qué ejecutaría la web, también al instalarse, y ve los enlaces hacia fuera", () => {
  assert.deepEqual(programasSinLimite(web("", { "package.json": '{"scripts":{"build":"node build.mjs"}}' }), "node build.mjs"), []);
  assert.deepEqual(programasSinLimite(web(""), ""), [], "HTML ya hecho: no ejecuta nada");
  assert.match(programasSinLimite(web("", { "package.json": '{"dependencies":{"astro":"5"}}' }), "npm run build").join(), /npm \(1\).*npm run build/);
  assert.match(programasSinLimite(web("", { "package.json": '{"scripts":{"postinstall":"node x"}}' }), "").join(), /npm/);
  assert.match(programasSinLimite(web("", { "requirements.txt": "pillow" }), "{python} build.py").join(), /Python.*python build\.py/);
  const enlace = web("");
  symlinkSync("build.mjs", join(enlace, "dentro.mjs"));
  assert.deepEqual(programasSinLimite(enlace, "node build.mjs"), []);
  symlinkSync("../clave.txt", join(enlace, "datos.json"));
  assert.match(programasSinLimite(enlace, "node build.mjs").join(), /enlaces/);
});

test("Añadir web: sin «Me fío», se para antes de ejecutar nada y dice qué hacer", () => {
  const mirar = (copia: string) => spawnSync(process.execPath, [resolve("node_modules/tsx/dist/cli.mjs"), "src/app/mirar-programas.ts", copia, ""], { encoding: "utf-8" });
  const mal = mirar(web("", { "package.json": '{"scripts":{"build":"astro build"},"dependencies":{"astro":"5"}}' }));
  assert.equal(mal.status, 1);
  assert.match(mal.stderr, /No se ha ejecutado ninguno\.\nQué hacer: .*«Me fío de quien la hizo»/);
  assert.equal(mirar(web("")).status, 0);
});
