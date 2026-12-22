// Pruebas de «aligerar las fotos» (ronda 8, función 7).
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import { aligerar, fotosPesadas, merecePena } from "./aligerar.js";

test("merecePena: solo si se ahorra de verdad (100 KB y una quinta parte)", () => {
  assert.equal(merecePena(5_000_000, 400_000), true);
  assert.equal(merecePena(300_000, 250_000), false);
  assert.equal(merecePena(5_000_000, 4_500_000), false);
  assert.equal(merecePena(400_000, 500_000), false);
});

test("aligerar: reduce las pesadas con el mismo nombre y deja en paz las demás", async () => {
  const web = mkdtempSync(join(tmpdir(), "fotos-"));
  const salida = join(web, "salida");
  mkdirSync(join(web, "img"));
  // una foto «de cámara»: 3000 píxeles con ruido, que es lo que más pesa
  const b = await chromium.launch();
  const p = await b.newPage();
  const datos = (await p.evaluate(`(() => { const c = document.createElement("canvas"); c.width = 3000; c.height = 1500; const x = c.getContext("2d"); const d = x.createImageData(3000, 1500); let n = 7; for (let i = 0; i < d.data.length; i++) { n = (n * 16807) % 2147483647; d.data[i] = i % 4 === 3 ? 255 : 100 + (n % 60); } x.putImageData(d, 0, 0); return c.toDataURL("image/jpeg", 0.98); })()`)) as string;
  await b.close();
  writeFileSync(join(web, "img/grande.jpg"), Buffer.from(datos.split(",")[1], "base64"));
  writeFileSync(join(web, "img/rota.jpg"), "esto no es una foto".repeat(40_000));
  writeFileSync(join(web, "img/icono.png"), "pequeño");
  const r = await aligerar(web, ["img/grande.jpg", "img/rota.jpg", "img/icono.png"], salida);
  assert.deepEqual(r.fotos.map((f) => f.archivo), ["img/grande.jpg"]);
  assert.deepEqual([r.fotos[0].despues.ancho, r.fotos[0].despues.alto], [2000, 1000]);
  assert.equal(statSync(join(salida, "img/grande.jpg")).size, r.fotos[0].despues.bytes);
  assert.equal(existsSync(join(salida, "img/icono.png")), false);
  assert.deepEqual(r.fallidas, ["img/rota.jpg"]);
  assert.equal(r.miradas, 3);
});

test("fotosPesadas: solo las que baja un visitante", () => {
  const f = (ruta: string, bytes = 900_000) => ({ ruta, bytes, sha: "x" });
  const archivos = [f("img/a.jpg"), f("img/b.PNG"), f("img/ligera.jpg", 1000), f("img/subidas/original.jpg"), f("doc.pdf"), f(".guardian/x.png")];
  assert.deepEqual(fotosPesadas(archivos, "# no se publica\nimg/subidas\n*.pdf\n").map((x) => x.ruta), ["img/a.jpg", "img/b.PNG"]);
});
