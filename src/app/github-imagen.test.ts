// Segunda tanda, mejora 1: la app enseña la vista previa (comparacion.png) que el Guardián dejó en GitHub.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { rmSync } from "node:fs";
import type { AddressInfo } from "node:net";

const REPO = "prueba-imagen/web";
const CACHE = "datos/cache/artefactos/prueba-imagen__web";

/** ZIP mínimo (archivos guardados tal cual), como un artefacto de GitHub. */
function zip(archivos: [string, Buffer][]): Buffer {
  const partes: Buffer[] = [];
  const indice: Buffer[] = [];
  let pos = 0;
  for (const [nombre, datos] of archivos) {
    const n = Buffer.from(nombre);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt32LE(datos.length, 18);
    local.writeUInt32LE(datos.length, 22);
    local.writeUInt16LE(n.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt32LE(datos.length, 20);
    central.writeUInt32LE(datos.length, 24);
    central.writeUInt16LE(n.length, 28);
    central.writeUInt32LE(pos, 42);
    partes.push(local, n, datos);
    indice.push(central, n);
    pos += 30 + n.length + datos.length;
  }
  const fin = Buffer.alloc(22);
  fin.writeUInt32LE(0x06054b50, 0);
  fin.writeUInt16LE(archivos.length, 8);
  fin.writeUInt16LE(archivos.length, 10);
  fin.writeUInt32LE(indice.reduce((s, b) => s + b.length, 0), 12);
  fin.writeUInt32LE(pos, 16);
  return Buffer.concat([...partes, ...indice, fin]);
}

test("imagenDelArtefacto: baja comparacion.png del artefacto una sola vez y no sirve otros archivos", async () => {
  const png = Buffer.from("89504e47-imagen-de-mentira");
  let bajadas = 0;
  const server = createServer((req, res) => {
    const u = req.url!;
    if (u.endsWith("/runs/7/artifacts")) return res.end(JSON.stringify({ artifacts: [{ id: 70, name: "guardian", expired: false }] }));
    if (u.endsWith("/artifacts/70/zip")) {
      bajadas++;
      return res.end(zip([["aviso.md", Buffer.from("# hola")], ["capturas/comparacion.png", png]]));
    }
    res.writeHead(404).end("{}");
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  process.env.GITHUB_API = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  process.env.GITHUB_TOKEN = "ghp_dementira";
  rmSync(CACHE, { recursive: true, force: true });
  const { imagenDelArtefacto } = await import("./github.js");
  try {
    assert.deepEqual(await imagenDelArtefacto(REPO, 7, "comparacion.png"), png);
    assert.deepEqual(await imagenDelArtefacto(REPO, 7, "comparacion.png"), png);
    assert.equal(bajadas, 1, "la segunda vez sale del disco");
    assert.equal(await imagenDelArtefacto(REPO, 7, "panel.png"), undefined, "no está en el artefacto");
    assert.equal(await imagenDelArtefacto(REPO, 7, "../aviso.md"), undefined, "solo imágenes .png por su nombre");
  } finally {
    server.close();
    rmSync(CACHE, { recursive: true, force: true });
  }
});
