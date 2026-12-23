// El guion del mes tiene que ser posible: cada guardado lo deja el panel, y los cambios buenos dejan la web en pie.
import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { panelLoDeja, BORRAR } from "../cliente-torpe/mutaciones.js";
import { diferencias } from "../guardian/cambios.js";
import { GUION } from "./mes-guion.js";
import { crearMeson } from "./mes-web.js";

test("mes: el panel deja hacer cada guardado del guion, cada uno cambia algo y los buenos no rompen la web", () => {
  const dir = mkdtempSync(join(tmpdir(), "mes-"));
  try {
    const web = join(dir, "web");
    crearMeson(web, (n) => Buffer.from(`foto ${n}`));
    let veces = 0;
    const p = { carpeta: web, foto: (cual: string) => Buffer.from(`${cual} ${veces++}`) };
    const generar = () => spawnSync(process.execPath, ["build.mjs"], { cwd: web, encoding: "utf-8" });
    assert.equal(generar().status, 0, generar().stderr);
    for (const s of GUION)
      for (const paso of [...s.pasos, ...(s.tipo === "rompe" ? s.arreglo! : [])]) {
        const antes = join(dir, "antes");
        rmSync(antes, { recursive: true, force: true });
        cpSync(web, antes, { recursive: true, filter: (f) => !/herramienta|dist$/.test(f) });
        paso(p);
        if (s.marcos) continue;
        const d = diferencias(antes, web, ".pages.yml");
        assert.ok(d.cambios.length + d.fotosNuevas.length + d.fotosBorradas.length + d.entradasBorradas.length || s.arreglo, `${s.id}: no cambia nada`);
        // (al mover un plato, los que se comparan son otros: el detalle que falta en uno no lo ha borrado nadie)
        for (const c of d.cambios.filter((c) => c.def && !(c.ruta.length > 2 && c.despues === undefined))) {
          const uno = c.def!.list && Array.isArray(c.despues) ? c.despues : [c.despues ?? BORRAR];
          for (const v of uno) assert.ok(panelLoDeja({ def: { ...c.def!, list: undefined } } as any, v), `${s.id}: el panel no deja «${String(v)}» en ${c.etiqueta}`);
        }
        if (s.tipo === "bueno") assert.equal(generar().status, 0, `${s.id}: la web no se genera`);
      }
    assert.deepEqual(GUION.map((s) => s.dia), GUION.map((s) => s.dia).sort(), "el guion va por orden");
    assert.equal(new Set(GUION.map((s) => s.id)).size, GUION.length);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
