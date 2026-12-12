// Prueba de abrirPullRequest() contra un GitHub de mentira: comprueba qué se pide y en qué orden,
// sin tocar ningún repositorio de verdad.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";

test("abrirPullRequest: rama nueva desde main, textos dentro del árbol, fotos como blob, borra lo viejo y abre la PR", async () => {
  const pedidos: { metodo: string; ruta: string; cuerpo?: any }[] = [];
  const server = createServer((req, res) => {
    let datos = "";
    req.on("data", (c) => (datos += c));
    req.on("end", () => {
      const cuerpo = datos ? JSON.parse(datos) : undefined;
      pedidos.push({ metodo: req.method!, ruta: req.url!, cuerpo });
      const r = (x: unknown, estado = 200) => { res.writeHead(estado, { "Content-Type": "application/json" }); res.end(JSON.stringify(x)); };
      const u = req.url!;
      if (u.endsWith("/git/ref/heads/main")) return r({ object: { sha: "c0" } });
      if (u.endsWith("/git/commits/c0")) return r({ tree: { sha: "t0" } });
      if (u.includes("/git/trees/t0")) return r({ tree: [{ path: ".guardian/herramienta/src/viejo.ts", type: "blob" }, { path: "index.html", type: "blob" }] });
      if (u.endsWith("/git/blobs")) return r({ sha: "b1" });
      if (u.endsWith("/git/trees")) return r({ sha: "t1" });
      if (u.endsWith("/git/commits")) return r({ sha: "c1" });
      if (u.endsWith("/git/refs")) return r({});
      if (u.endsWith("/pulls")) return r({ html_url: "https://github.com/yo/web/pull/7" });
      r({ message: "no" }, 404);
    });
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  process.env.GITHUB_API = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  process.env.GITHUB_TOKEN = "ghp_dementira";
  const { abrirPullRequest } = await import("./github.js");
  try {
    const url = await abrirPullRequest("yo/web", {
      rama: "guardian-actualizar",
      titulo: "Guardián: poner al día",
      cuerpo: "…",
      archivos: new Map([
        [".guardian/herramienta/src/a.ts", Buffer.from("export const a = 1;\n")],
        [".guardian/herramienta/src/foto.heic", Buffer.from([0, 1, 2, 255])],
      ]),
      renovar: ".guardian/herramienta/",
    });
    assert.equal(url, "https://github.com/yo/web/pull/7");
    const arbol = pedidos.find((p) => p.metodo === "POST" && p.ruta.endsWith("/git/trees"))!.cuerpo;
    assert.equal(arbol.base_tree, "t0");
    const por = (path: string) => arbol.tree.find((x: any) => x.path === path);
    assert.equal(por(".guardian/herramienta/src/a.ts").content, "export const a = 1;\n");
    assert.equal(por(".guardian/herramienta/src/foto.heic").sha, "b1");
    assert.equal(por(".guardian/herramienta/src/viejo.ts").sha, null);
    assert.equal(por("index.html"), undefined, "lo de fuera de la herramienta no se toca");
    assert.deepEqual(pedidos.find((p) => p.ruta.endsWith("/git/commits") && p.metodo === "POST")!.cuerpo.parents, ["c0"]);
    assert.equal(pedidos.find((p) => p.ruta.endsWith("/pulls"))!.cuerpo.base, "main");
  } finally {
    server.close();
  }
});
