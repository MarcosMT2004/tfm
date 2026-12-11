// Pruebas del detector (generar la web).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import { construir, mirarEnNavegador, paginasQueMirar, servir } from "./detector.js";

test("construir: una web que no se genera (orden vacía) está lista al momento, sin ejecutar nada", async () => {
  const r = await construir("/carpeta-que-no-existe", "");
  assert.equal(r.ok, true);
});

test("paginasQueMirar: en una web que se genera, solo las páginas cuyo HTML ha cambiado", () => {
  const base = new Map([["index.html", "a"], ["b.html", "b"]]);
  const ahora = new Map([["index.html", "a"], ["b.html", "B"]]);
  assert.deepEqual(paginasQueMirar({ construir: "npm run build", paginas: ["index.html"] }, base, ahora), ["b.html"]);
});

test("paginasQueMirar: en una web que no se genera, el HTML no cambia nunca: se miran sus páginas principales", () => {
  const h = new Map([["index.html", "a"], ["b.html", "b"], ["404.html", "c"]]);
  assert.deepEqual(paginasQueMirar({ construir: "", paginas: ["index.html", "b.html"] }, h, h), ["index.html", "b.html"]);
});

test("mirarEnNavegador: una foto que pone el JavaScript al abrirse (y carga tarde, al bajar) y no existe es un recurso roto", async () => {
  const d = mkdtempSync(join(tmpdir(), "web-js-"));
  writeFileSync(join(d, "index.html"), `<p>Hola</p><div style="height:5000px"></div><script>const i = document.createElement("img"); i.loading = "lazy"; i.src = "img/no-esta.jpg"; document.body.append(i);</script>`);
  const { server, url } = await servir(d);
  const browser = await chromium.launch();
  try {
    const ps = await mirarEnNavegador(browser, url, ["index.html"]);
    assert.ok(ps.some((p) => p.tipo === "recurso-roto" && p.detalle.includes("img/no-esta.jpg")), JSON.stringify(ps));
  } finally {
    await browser.close();
    server.close();
  }
});
