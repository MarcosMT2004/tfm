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

test("construir: quita los colores de la consola del texto del error (salían como «[31m» en el informe)", async () => {
  const dir = mkdtempSync(join(tmpdir(), "colores-"));
  const r = await construir(dir, `node -e "console.error('\\x1b[31m! Invalid URL\\x1b[39m'); process.exit(1)"`);
  assert.equal(r.ok, false);
  assert.match(r.salida, /! Invalid URL/);
  assert.doesNotMatch(r.salida, /\x1b|\[31m/);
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
  // el servidor se cierra pase lo que pase: si se quedara abierto, la prueba no terminaría nunca
  let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
  try {
    browser = await chromium.launch();
    const ps = await mirarEnNavegador(browser, url, ["index.html"]);
    assert.ok(ps.some((p) => p.tipo === "recurso-roto" && p.detalle.includes("img/no-esta.jpg")), JSON.stringify(ps));
  } finally {
    await browser?.close();
    server.close();
  }
});

test("mirarEnNavegador: una foto vertical metida en una caja apaisada con «cover» se ve recortada", async () => {
  const d = mkdtempSync(join(tmpdir(), "web-recorte-"));
  // una foto de 90×160 (como la de un móvil) hecha con SVG, para no depender de archivos
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="90" height="160"><rect width="90" height="160" fill="red"/></svg>`;
  writeFileSync(join(d, "vertical.svg"), svg);
  writeFileSync(join(d, "index.html"), `<p>Hola</p><img src="vertical.svg" style="width:320px;height:180px;object-fit:cover">`);
  const { server, url } = await servir(d);
  const browser = await chromium.launch();
  try {
    const ps = await mirarEnNavegador(browser, url, ["index.html"]);
    const r = ps.find((p) => p.tipo === "foto-recortada");
    assert.ok(r, JSON.stringify(ps));
    assert.match(r!.detalle, /vertical\.svg/);
    assert.match(r!.detalle, /68 %/);
  } finally {
    await browser.close();
    server.close();
  }
});

test("mirarEnNavegador: mira varias páginas a la vez y da los fallos en el orden de las páginas", async () => {
  const dir = mkdtempSync(join(tmpdir(), "detector-"));
  const paginas = [0, 1, 2, 3, 4, 5, 6, 7].map((n) => `p${n}.html`);
  for (const p of paginas) writeFileSync(join(dir, p), `<body><p>undefined</p><script>throw new Error("fallo en ${p}")</script>`);
  const { server, url } = await servir(dir);
  const browser = await chromium.launch();
  try {
    const t = Date.now();
    const ps = await mirarEnNavegador(browser, url, paginas);
    assert.deepEqual([...new Set(ps.filter((p) => p.tipo === "error-js").map((p) => p.detalle))], paginas.map((p) => `fallo en ${p}`));
    // de una en una, solo las esperas ya son 8 páginas × 2 pantallas × 0,4 s = 6,4 s
    assert.ok(Date.now() - t < 6000, `ha tardado ${Date.now() - t} ms`);
  } finally {
    await browser.close();
    server.close();
  }
});

test("paginasQueMirar: si se genera pero ningún HTML cambia, se miran las principales (los datos los lee el JavaScript)", () => {
  const h = new Map([["index.html", "a"], ["media.html", "b"]]);
  assert.deepEqual(paginasQueMirar({ construir: "node x.mjs", paginas: ["index.html"] }, h, h), ["index.html"]);
});
