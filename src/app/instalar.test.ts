// Pruebas de «instalar y actualizar el Guardián con un botón» (idea 1 de la ronda 4).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ajustarFlujo, entradasDelArbol, huellaHerramienta, versionAlDia } from "./instalar.js";

function herramienta(texto: string): string {
  const d = mkdtempSync(join(tmpdir(), "herr-"));
  mkdirSync(join(d, "src"));
  writeFileSync(join(d, "src/a.ts"), texto);
  for (const f of ["package.json", "package-lock.json", "tsconfig.json"]) writeFileSync(join(d, f), "{}");
  return d;
}

test("huellaHerramienta: la misma herramienta da la misma huella; un cambio en el código la cambia", () => {
  assert.equal(huellaHerramienta(herramienta("uno")), huellaHerramienta(herramienta("uno")));
  assert.notEqual(huellaHerramienta(herramienta("uno")), huellaHerramienta(herramienta("dos")));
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
