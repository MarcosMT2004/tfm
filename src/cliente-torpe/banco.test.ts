import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Banco } from "./banco.js";

test("cerrar borra las copias de trabajo (cada una es la web entera) y deja la base", async () => {
  // antes se quedaban en resultados/tmp: tras unas cuantas pasadas, 51 GB y el disco lleno
  const tmp = mkdtempSync(join(tmpdir(), "banco-"));
  const banco = new Banco({ salida: "dist" } as any, "no-hace-falta", tmp);
  const carpeta = join(tmp, "trabajo-0");
  mkdirSync(join(carpeta, "dist"), { recursive: true });
  mkdirSync(join(tmp, "base"));
  (banco as any).trabajos.push({ carpeta, server: { close() {} }, url: "", ocupado: false });
  await banco.cerrar();
  assert.equal(existsSync(carpeta), false);
  assert.equal(existsSync(join(tmp, "base")), true);
});
