// Botones para el cliente en su propio panel (ronda 7, idea 1, 22-12-2026): «Deshacer mi último cambio» y
// «Volver a revisar mi web», con las «actions» de Pages CMS.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import YAML from "yaml";
import { conBotones } from "./botones.js";

const PANEL = `# el panel de Ana\ncontent:\n  - name: inicio # la portada\n    type: file\n    path: datos/inicio.json\n`;

test("conBotones: añade los dos botones al final, sin tocar una letra de lo que ya había", () => {
  const nuevo = conBotones(PANEL)!;
  assert.ok(nuevo.startsWith(PANEL));
  const { actions, content } = YAML.parse(nuevo);
  assert.equal(content.length, 1);
  assert.deepEqual(actions.map((a: any) => [a.label, a.workflow]), [["Deshacer mi último cambio", "deshacer.yml"], ["Volver a revisar mi web", "guardian.yml"]]);
  for (const a of actions) {
    assert.ok(a.confirm.title && a.confirm.message && a.confirm.button, "antes de hacer nada, se explica qué va a pasar");
    assert.equal(a.cancelable, false, "a medias no se puede parar");
  }
});

test("conBotones: si ya están, no hay nada que cambiar; si la web tiene otros botones, se respetan", () => {
  assert.equal(conBotones(conBotones(PANEL)!), undefined);
  const otros = conBotones(`actions:\n    - name: fotos\n      label: Optimizar fotos\n      workflow: fotos.yml\n${PANEL}`)!;
  assert.deepEqual(YAML.parse(otros).actions.map((a: any) => a.name), ["deshacer", "revisar", "fotos"]);
  const vacio = conBotones("actions: []\n" + PANEL);
  assert.equal(vacio, undefined, "escrito de otra forma: mejor no tocarlo que romper el panel");
});

test("los dos flujos aceptan lo que manda Pages CMS («payload») y no lo usan para nada", () => {
  for (const f of ["deshacer.yml", "guardian.yml"]) {
    const texto = readFileSync(`plantillas/${f}`, "utf-8");
    const p = YAML.parse(texto).on.workflow_dispatch.inputs.payload;
    assert.ok(p, `${f}: sin esto GitHub rechaza el botón`);
    assert.equal(p.required, false, "la app y el otro flujo lo lanzan sin payload");
    assert.doesNotMatch(texto, /inputs\.payload/, "lo escribe el cliente: no se mete en ningún comando");
  }
});

// El paso «Deshacer» de verdad (el que corre en GitHub), sobre un repositorio de mentira
const paso = YAML.parse(readFileSync("plantillas/deshacer.yml", "utf-8")).jobs.deshacer.steps.find((s: any) => s.name === "Deshacer").run;
function repo() {
  const raiz = mkdtempSync(join(tmpdir(), "deshacer-"));
  const dir = join(raiz, "web");
  const git = (...a: string[]) => execFileSync("git", ["-c", "user.name=Ana", "-c", "user.email=ana@example.com", ...a], { cwd: a[0] === "init" ? raiz : dir, encoding: "utf-8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  git("init", "-q", "--bare", "origen.git");
  git("init", "-q", "-b", "contenido", "web");
  git("remote", "add", "origin", join(raiz, "origen.git"));
  const guardar = (texto: string, mensaje: string, archivo = "datos.txt") => { writeFileSync(join(dir, archivo), texto); git("add", "-A"); git("commit", "-qm", mensaje); };
  guardar("cero", "La web");
  const deshacer = () => {
    const resumen = join(raiz, "resumen.md");
    writeFileSync(resumen, "");
    const r = spawnSync("bash", ["-e", "-c", paso], { cwd: dir, env: { ...process.env, HASTA: "ultimo", GITHUB_STEP_SUMMARY: resumen }, encoding: "utf-8" });
    return { codigo: r.status, resumen: readFileSync(resumen, "utf-8") };
  };
  return { guardar, deshacer, leer: (f = "datos.txt") => readFileSync(join(dir, f), "utf-8"), git, borrar: () => rmSync(raiz, { recursive: true, force: true }) };
}
const enLinux = { skip: process.platform === "win32" && "el paso corre en GitHub (Linux)" };

test("deshacer: pulsar dos veces deshace los dos últimos cambios, uno cada vez", enLinux, () => {
  const r = repo();
  try {
    r.guardar("uno", "Update datos.txt (via Pages CMS)");
    r.guardar("dos", "Update datos.txt (via Pages CMS)");
    assert.equal(r.deshacer().codigo, 0);
    assert.equal(r.leer(), "uno");
    assert.equal(r.deshacer().codigo, 0);
    assert.equal(r.leer(), "cero");
    const tercera = r.deshacer();
    assert.equal(tercera.codigo, 0);
    assert.match(tercera.resumen, /No hay ningún cambio/);
    assert.equal(r.leer(), "cero");
  } finally { r.borrar(); }
});

test("deshacer: el botón del cliente nunca deshace un cambio de código de Marcos", enLinux, () => {
  const r = repo();
  try {
    r.guardar("uno", "Update datos.txt (via Pages CMS)");
    r.guardar("body{}", "Nuevo diseño", "estilos.css");
    assert.equal(r.deshacer().codigo, 0);
    assert.equal(r.leer(), "cero");
    assert.equal(r.leer("estilos.css"), "body{}");
  } finally { r.borrar(); }
});

test("deshacer: si después se ha tocado lo mismo, no se fuerza: se deja como estaba y se explica", enLinux, () => {
  const r = repo();
  try {
    r.guardar("uno", "Update datos.txt (via Pages CMS)");
    r.guardar("de Marcos", "Arreglo a mano");
    const d = r.deshacer();
    assert.equal(d.codigo, 1);
    assert.match(d.resumen, /No se puede deshacer solo/);
    assert.equal(r.leer(), "de Marcos");
    assert.equal(r.git("status", "--porcelain"), "");
  } finally { r.borrar(); }
});
