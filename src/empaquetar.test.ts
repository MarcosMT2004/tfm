// El paquete que se le daría a quien compre la app: ni webs, ni datos, ni direcciones de Marcos, y con todo lo que hace falta.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { crearZip } from "./app/zip.js";
import { archivosDelPaquete, loMio, sinComentarios } from "./empaquetar.js";

test("lleva lo necesario para arrancar y poner el Guardián, sin pruebas ni webs de nadie", () => {
  const a = archivosDelPaquete();
  for (const f of ["package.json", "package-lock.json", "LEEME.txt", "abrir-guardian.cmd", "abrir-guardian.ps1", "abrir-guardian.command", "src/app/servidor.ts", "src/preparar.ts", "src/guardian/main.ts", "src/app/clonar.mjs", "plantillas/guardian.yml", "plantillas/demo/.pages.yml", "webs/demo.json", "src/app/estatico/estilos.css"])
    assert.ok(a.has(f), `falta ${f}`);
  assert.deepEqual([...a.keys()].filter((f) => /\.test\.ts$|^docs|^datos|token-github|fotos-de-prueba|^webs\/(?!demo)|estudio\/comparativa-webs|usuarios/.test(f)), []);
  assert.deepEqual([...a.keys()].filter((f) => /^(src|plantillas)/.test(f) && !existsSync(f)), []);
});

test("quita los comentarios sin tocar el código ni lo que va entre comillas", () => {
  const t = sinComentarios("a.ts", '// de Víctor\nconst a: string = "// esto se queda: ñ"; /* fuera */\nexport { b } from "./b.js";\nconst b = 1;');
  assert.doesNotMatch(t, /Víctor|fuera/);
  assert.match(t, /"\/\/ esto se queda: ñ"/);
  assert.equal(sinComentarios("a.css", "a { b: c } /* Marcos */"), "a { b: c } ");
});

test("encuentra lo que es de Marcos: su nombre, sus webs, sus rutas y su correo", () => {
  const m = (t: string) => loMio(new Map([["x.ts", Buffer.from(t)]])).length;
  for (const t of ['"avisa a Marcos"', "MarcosMT2004/tfm", "webs/victorcorts.json", "Tierra Llana", "C:\\Users\\marcu\\cosas", "alguien@upv.edu.es"]) assert.equal(m(t), 1, t);
  assert.equal(m('"los marcos de fotos"'), 0);
});

test("el .zip deja el arranque de Mac y Linux listo para el doble clic", () => {
  const d = mkdtempSync(join(tmpdir(), "zip-"));
  writeFileSync(join(d, "x.zip"), crearZip(new Map([["g/abrir.command", Buffer.from("hola")], ["g/leeme.txt", Buffer.from("x")]])));
  assert.match(execFileSync("unzip", ["-Z", join(d, "x.zip")], { encoding: "utf-8" }), /^-rwxr-xr-x .*abrir\.command$/m);
});

test("en el paquete no queda nada de Marcos", () => assert.deepEqual(loMio(archivosDelPaquete()), []));

test("lo que haya suelto en las carpetas y no esté en git no entra en el paquete", () => {
  const f = "plantillas/demo/notas-sueltas.txt";
  writeFileSync(f, "algo mío");
  try {
    assert.ok(!archivosDelPaquete().has(f));
  } finally {
    rmSync(f);
  }
});

test("si hubiera una clave o una contraseña, no se hace el paquete", () => {
  const m = (t: string) => loMio(new Map([["x.ts", Buffer.from(t)]])).length;
  for (const t of [`ghp_${"a".repeat(36)}`, `github_pat_${"A1".repeat(20)}`, "-----BEGIN PRIVATE KEY-----", `sk-ant-${"x".repeat(30)}`, `AKIA${"A".repeat(16)}`]) assert.equal(m(t), 1, t);
  assert.equal(m("empieza por «github_pat_» o «ghp_»"), 0);
});
