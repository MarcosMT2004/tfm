// Fallo del 17-12: Marcos aceptó la actualización en GitHub y la app seguía diciendo «Guardián sin
// actualizar»; al volver a proponerla, «No hay nada que cambiar», pero el aviso no se iba.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { AddressInfo } from "node:net";

// un solo GitHub de mentira para el archivo (github.ts lee la dirección una vez, al cargarse)
const huellas: Record<string, string> = { web: "vieja", otra: "vieja" };
const server = createServer((req, res) => {
  const r = (x: unknown, estado = 200) => { res.writeHead(estado, { "Content-Type": "application/json" }); res.end(JSON.stringify(x)); };
  const u = req.url!;
  const m = u.match(/^\/repos\/yo\/(web|otra)(\/.*)?$/);
  if (!m) return r({ message: "no" }, 404);
  const [, repo, resto = ""] = m;
  if (!resto) return r({ html_url: `https://github.com/yo/${repo}`, private: true, default_branch: "contenido" });
  if (resto.startsWith("/contents/.guardian/version.json")) return r({ content: Buffer.from(JSON.stringify({ huella: huellas[repo], fecha: "2026-12-17" })).toString("base64") });
  if (resto.startsWith("/contents/.github/workflows/guardian.yml") || resto === "/branches/contenido") return r({});
  if (resto === "/git/ref/heads/main") return r({ object: { sha: "c0" } });
  if (resto === "/git/commits/c0") return r({ tree: { sha: "t0" } });
  if (resto.startsWith("/git/trees/t0")) return r({ tree: [] });
  if (resto === "/git/trees") return r({ sha: "t0" }); // el mismo árbol: ya lo tiene todo
  r({ message: "no" }, 404);
});
const listo = new Promise<void>((ok) =>
  server.listen(0, "127.0.0.1", () => {
    process.env.GITHUB_API = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    process.env.GITHUB_TOKEN = "ghp_dementira";
    process.env.GUARDIAN_CACHE_DISCO = join(mkdtempSync(join(tmpdir(), "al-dia-")), "cache.json");
    ok();
  }),
);
server.unref();

test("«No hay nada que cambiar» olvida lo guardado: la siguiente pantalla ya ve la versión nueva", async () => {
  await listo;
  const { estadoRepo, abrirPullRequest } = await import("./github.js");
  assert.equal((await estadoRepo("yo/web")).version?.huella, "vieja");
  await new Promise((ok) => setTimeout(ok, 300)); // lo guardado ya está también en el disco
  huellas.web = "nueva"; // Marcos acepta la PR en GitHub
  await assert.rejects(abrirPullRequest("yo/web", { rama: "guardian-actualizar", titulo: "t", cuerpo: "c", archivos: new Map([["a.txt", Buffer.from("a")]]) }), /No hay nada que cambiar/);
  assert.equal((await estadoRepo("yo/web")).version?.huella, "nueva", "ni la memoria ni el disco dan la vieja");
});

test("estadoWeb: antes de avisar de «Guardián sin actualizar», mira la versión en GitHub sin lo guardado", async () => {
  await listo;
  const { huellaHerramienta } = await import("./instalar.js");
  const { estadoRepo } = await import("./github.js");
  const { estadoWeb } = await import("./estado.js");
  assert.equal((await estadoRepo("yo/otra")).version?.huella, "vieja"); // queda guardada la vieja
  huellas.otra = huellaHerramienta(); // se acepta la PR en GitHub
  const e = await estadoWeb({ id: "otra", nombre: "Otra", repo: "yo/otra" } as any, false);
  assert.equal(e.alDia, true);
});
