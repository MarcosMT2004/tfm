// Pruebas de «instalar y actualizar el Guardián con un botón» (idea 1 de la ronda 4).
import { test } from "node:test";
import assert from "node:assert/strict";
import { appendFileSync, cpSync, mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ajustarFlujo, assetsIgnoreConGuardian, archivosHerramienta, entradasDelArbol, huellaHerramienta, versionAlDia } from "./instalar.js";

// Una herramienta de mentira: el Guardián (src/guardian/main.ts) usa a.ts; la app no la usa el Guardián.
function herramienta(texto: string, app = "app"): string {
  const d = mkdtempSync(join(tmpdir(), "herr-"));
  for (const c of ["src/guardian", "src/cliente-torpe", "src/app"]) mkdirSync(join(d, c), { recursive: true });
  writeFileSync(join(d, "src/guardian/main.ts"), 'import { a } from "../cliente-torpe/a.js";\nimport type { B } from "./b.js";\n');
  writeFileSync(join(d, "src/guardian/b.ts"), "export type B = 1;\n");
  writeFileSync(join(d, "src/guardian/main.test.ts"), "prueba\n");
  writeFileSync(join(d, "src/cliente-torpe/a.ts"), texto);
  writeFileSync(join(d, "src/app/servidor.ts"), app);
  for (const f of ["package.json", "package-lock.json", "tsconfig.json"]) writeFileSync(join(d, f), "{}");
  return d;
}

test("huellaHerramienta: la misma herramienta da la misma huella; un cambio en el código la cambia", () => {
  assert.equal(huellaHerramienta(herramienta("uno")), huellaHerramienta(herramienta("uno")));
  assert.notEqual(huellaHerramienta(herramienta("uno")), huellaHerramienta(herramienta("dos")));
});

test("archivosHerramienta: solo lo que usa el Guardián (sin la app ni las pruebas)", () => {
  assert.deepEqual([...archivosHerramienta(herramienta("uno")).keys()].sort(), [
    "package-lock.json",
    "package.json",
    "src/cliente-torpe/a.ts",
    "src/guardian/b.ts",
    "src/guardian/main.ts",
    "tsconfig.json",
  ]);
});

test("huellaHerramienta: un cambio en la app no deja viejo al Guardián de las webs", () => {
  assert.equal(huellaHerramienta(herramienta("uno", "app 1")), huellaHerramienta(herramienta("uno", "app 2")));
});

test("versionAlDia: sin versión apuntada (instalada antes del 12-12) o con otra huella, está vieja", () => {
  assert.equal(versionAlDia(undefined, "abc"), false);
  assert.equal(versionAlDia({ huella: "xyz", fecha: "2026-12-11" }, "abc"), false);
  assert.equal(versionAlDia({ huella: "abc", fecha: "2026-12-12" }, "abc"), true);
});

test("ajustarFlujo: al actualizar se conserva lo propio de la web (su flujo de publicar y los paquetes de Python)", () => {
  const plantilla = 'env:\n  FLUJO_PUBLICAR: ""\n  PIP_PAQUETES: ""\n  NUEVO: si\n';
  const actual = 'env:\n  FLUJO_PUBLICAR: "publicar.yml"\n  PIP_PAQUETES: "pillow pyyaml"\n';
  assert.equal(ajustarFlujo(plantilla, actual), 'env:\n  FLUJO_PUBLICAR: "publicar.yml"\n  PIP_PAQUETES: "pillow pyyaml"\n  NUEVO: si\n');
  // 24-12: actualizar volvía a encender los correos que se habían apagado
  assert.equal(ajustarFlujo('  AVISOS_AL_CLIENTE: "si"\n', '  AVISOS_AL_CLIENTE: "no"\n'), '  AVISOS_AL_CLIENTE: "no"\n');
  assert.equal(ajustarFlujo('  INFORME_AL_CLIENTE: "no" # nota\n', '  INFORME_AL_CLIENTE: "si" # nota\n'), '  INFORME_AL_CLIENTE: "si" # nota\n');
});

test("entradasDelArbol: manda los archivos nuevos y borra los de la herramienta vieja que ya no existen", () => {
  const nuevos = new Map([
    [".guardian/herramienta/src/a.ts", Buffer.from("a")],
    [".guardian.json", Buffer.from("{}")],
  ]);
  const remotos = [".guardian/herramienta/src/a.ts", ".guardian/herramienta/src/viejo.ts", "index.html"];
  const e = entradasDelArbol(nuevos, remotos, ".guardian/herramienta/");
  assert.deepEqual(e.map((x) => [x.path, x.sha === null ? "borrar" : "poner"]).sort(), [
    [".guardian.json", "poner"],
    [".guardian/herramienta/src/a.ts", "poner"],
    [".guardian/herramienta/src/viejo.ts", "borrar"],
  ]);
});

test("assetsIgnoreConGuardian: en webs que se publican desde la raíz, añade lo del Guardián a lo que no se publica (una vez)", () => {
  // Víctor publica la raíz del repositorio en Cloudflare: sin esto, .guardian (con la herramienta) se publicaría
  const nuevo = assetsIgnoreConGuardian("node_modules\n.git\n")!;
  assert.equal(nuevo, "node_modules\n.git\n.guardian\n.guardian.json\n");
  assert.equal(assetsIgnoreConGuardian(nuevo), undefined); // ya está: no hay que tocarlo
  assert.equal(assetsIgnoreConGuardian("a\n.guardian\n"), "a\n.guardian\n.guardian.json\n");
  assert.equal(assetsIgnoreConGuardian("sin salto"), "sin salto\n.guardian\n.guardian.json\n");
});

test("archivosParaActualizar: lleva también el Guardián al revés (mi-cambio.yml y su código), con los ajustes de la web", async () => {
  const { archivosParaActualizar } = await import("./instalar.js");
  const actual = 'env:\n  FLUJO_PUBLICAR: "publicar.yml"\n  PIP_PAQUETES: "pillow"\n';
  const a = archivosParaActualizar(actual, ".");
  const flujo = a.get(".github/workflows/mi-cambio.yml")?.toString() ?? "";
  assert.match(flujo, /branches: \[codigo\]/);
  assert.match(flujo, /FLUJO_PUBLICAR: "publicar.yml"/);
  assert.match(flujo, /PIP_PAQUETES: "pillow"/);
  assert.ok(a.has(".guardian/herramienta/src/guardian/mi-cambio.ts"));
  assert.ok(a.has(".guardian/herramienta/src/guardian/codigo.ts")); // lo que importa mi-cambio.ts
  // «Publicar lo revisado» solo se renueva donde ya está: a las demás no se les cambia la rama sin decirlo
  assert.ok(!a.has(".github/workflows/publicado.yml"));
  assert.ok(!archivosParaActualizar('env:\n  FLUJO_PUBLICAR: ""\n', ".").has(".github/workflows/publicado.yml"));
  assert.ok(archivosParaActualizar('env:\n  FLUJO_PUBLICAR: "publicado.yml"\n', ".").has(".github/workflows/publicado.yml"));
});

test("archivosHerramienta (ronda 6): la copia de la web puede preparar el informe del mes (no le falta ningún archivo al cargarse)", { timeout: 60_000 }, async () => {
  // En GitHub falló la primera vez: vista.ts lee el logo (icono.svg) al cargarse y no iba en la copia.
  const { mkdtempSync, mkdirSync, writeFileSync, symlinkSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join, dirname, resolve } = await import("node:path");
  const { execFileSync } = await import("node:child_process");
  const { archivosHerramienta } = await import("./instalar.js");
  const dir = mkdtempSync(join(tmpdir(), "herramienta-"));
  for (const [ruta, datos] of archivosHerramienta()) {
    mkdirSync(dirname(join(dir, ruta)), { recursive: true });
    writeFileSync(join(dir, ruta), datos);
  }
  symlinkSync(resolve("node_modules"), join(dir, "node_modules"));
  const salida = execFileSync(process.execPath, ["--import", "tsx", "-e", 'import("./src/app/informe-pdf.ts").then((m) => console.log(typeof m.htmlDelInforme))'], { cwd: dir, encoding: "utf-8" });
  assert.match(salida, /function/);
});

test("huellaHerramienta (17-12): tocar la app de verdad (github.ts, estado.ts) no deja vieja la web; el Guardián y el informe sí", () => {
  // copia real de la herramienta: el informe del mes importa github.ts y, con él, media app
  const raiz = mkdtempSync(join(tmpdir(), "huella-real-"));
  for (const r of ["src", "package.json", "package-lock.json", "tsconfig.json"]) cpSync(r, join(raiz, r), { recursive: true });
  const antes = huellaHerramienta(raiz);
  for (const r of ["src/app/github.ts", "src/app/estado.ts", "src/app/bandeja.ts"]) appendFileSync(join(raiz, r), "\n// cambio solo de la app\n");
  assert.equal(huellaHerramienta(raiz), antes, "la app no cuenta");
  assert.ok(archivosHerramienta(raiz).has("src/app/github.ts"), "pero se sigue copiando: el informe lo usa");
  appendFileSync(join(raiz, "src/app/informe-pdf.ts"), "\n// cambio del informe\n");
  const conInforme = huellaHerramienta(raiz);
  assert.notEqual(conInforme, antes, "el informe sí cuenta");
  appendFileSync(join(raiz, "src/guardian/main.ts"), "\n// cambio del Guardián\n");
  assert.notEqual(huellaHerramienta(raiz), conInforme, "el Guardián sí cuenta");
});
