// Copiar una web de GitHub sin tener git instalado (un ordenador limpio no lo trae).
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("clonar.mjs: baja la última versión con la clave, y si no puede dice qué hacer", async () => {
  const d = mkdtempSync(join(tmpdir(), "clonar-"));
  mkdirSync(join(d, "ana-web-123/datos"), { recursive: true });
  writeFileSync(join(d, "ana-web-123/datos/año.json"), "{}");
  execFileSync("tar", ["-czf", "x.tar.gz", "ana-web-123"], { cwd: d });
  let clave: string | undefined;
  const s = createServer((q, r) => {
    clave = q.headers.authorization;
    if (q.url === "/repos/ana/corte/tarball") return void (r.writeHead(200, { "Content-Length": 9999 }).write("a medias"), setTimeout(() => r.destroy(), 50));
    q.url === "/repos/ana/web/tarball" ? r.end(readFileSync(join(d, "x.tar.gz"))) : r.writeHead(404).end();
  }).listen(0, "127.0.0.1");
  await new Promise((r) => s.once("listening", r));
  const correr = (repo: string) =>
    new Promise<{ fin: number | null; dice: string }>((listo) => {
      const p = spawn(process.execPath, ["src/app/clonar.mjs", repo, join(d, "copia")], { env: { ...process.env, GITHUB_API: `http://127.0.0.1:${(s.address() as AddressInfo).port}`, GITHUB_TOKEN: "clave-de-prueba" } });
      let dice = "";
      for (const f of [p.stdout, p.stderr]) f.on("data", (x) => (dice += x));
      p.on("close", (fin) => listo({ fin, dice }));
    });
  try {
    assert.equal((await correr("ana/web")).fin, 0);
    assert.equal(readFileSync(join(d, "copia/datos/año.json"), "utf-8"), "{}");
    assert.equal(clave, "Bearer clave-de-prueba");
    const mal = await correr("ana/otra");
    assert.equal(mal.fin, 1);
    assert.match(mal.dice, /no encuentra «ana\/otra»[^]*Qué hacer: /);
    assert.doesNotMatch(mal.dice, /clave-de-prueba/);
    // se corta a mitad: antes salía el error de JavaScript, sin decir qué hacer
    const corte = await correr("ana/corte");
    assert.equal(corte.fin, 1);
    assert.match(corte.dice, /^La descarga se ha cortado\.\nQué hacer: [^\n]+\n$/);
  } finally {
    s.close();
  }
});
