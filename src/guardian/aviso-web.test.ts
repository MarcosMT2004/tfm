// Pruebas del aviso con fechas (ronda 8, función 3).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import YAML from "yaml";
import { chromium } from "playwright";
import { avisosDelAvisoWeb, conAvisoEnElPanel, conEtiqueta, dondeSePublica, guionDelAviso } from "./aviso-web.js";

test("dondeSePublica: la carpeta que cada tipo de web copia tal cual", () => {
  assert.deepEqual(dondeSePublica(["public/favicon.ico", "src/pages/index.astro"], "dist", undefined), { carpeta: "public", url: "" });
  assert.deepEqual(dondeSePublica(["static/x.css", "hugo.toml"], "public", undefined), { carpeta: "static", url: "" });
  assert.deepEqual(dondeSePublica(["index.html"], ".", undefined), { carpeta: "", url: "" });
  // si no, junto a las fotos que sube el cliente, que se publican seguro
  assert.deepEqual(dondeSePublica(["build.mjs"], "dist", { input: "img/subidas", output: "/img/subidas" }), { carpeta: "img/subidas", url: "/img/subidas" });
  assert.equal(dondeSePublica(["build.mjs"], "dist", { input: "src/fotos", output: "src/fotos" }), undefined);
});

test("conEtiqueta: pone la línea antes de </body>, una sola vez, y según el tipo de archivo", () => {
  assert.equal(conEtiqueta("index.html", "<body>\n<p>a</p>\n</body>", "/aviso.js"), "<body>\n<p>a</p>\n<script src=/aviso.js defer></script>\n</body>");
  assert.equal(conEtiqueta("src/Base.astro", "  <slot />\n  </body>", "/aviso.js"), '  <slot />\n  <script is:inline src="/aviso.js" defer></script>\n  </body>');
  assert.equal(conEtiqueta("build.py", 'html = f"</body></html>"', "/aviso.js"), 'html = f"<script src=/aviso.js defer></script></body></html>"');
  assert.equal(conEtiqueta("index.html", "<script src=/aviso.js defer></script></body>", "/aviso.js"), undefined);
  assert.equal(conEtiqueta("trozo.html", "<p>sin cuerpo</p>", "/aviso.js"), undefined);
  assert.equal(conEtiqueta("nota.md", "se pone antes de </body>", "/aviso.js"), undefined);
});

test("conAvisoEnElPanel: añade la sección al panel sin tocar lo demás, y no la repite", () => {
  const panel = "# mi panel\ncontent:\n  - name: inicio\n    type: file\n    path: a.json\n    fields: []\nactions:\n  - name: x\n";
  const nuevo = conAvisoEnElPanel(panel, "public/aviso.json")!;
  const y = YAML.parse(nuevo);
  assert.deepEqual(y.content.map((c: any) => c.name), ["inicio", "aviso"]);
  assert.equal(y.content[1].path, "public/aviso.json");
  assert.deepEqual(y.content[1].fields.map((f: any) => f.name), ["texto", "desde", "hasta", "enlace"]);
  assert.equal(y.actions[0].name, "x");
  assert.match(nuevo, /^# mi panel/);
  assert.equal(conAvisoEnElPanel(nuevo, "public/aviso.json"), undefined);
  // un panel con las listas pegadas al margen
  assert.equal(YAML.parse(conAvisoEnElPanel("content:\n- name: inicio\n  type: file\n", "aviso.json")!).content.length, 2);
});

test("avisosDelAvisoWeb: fechas al revés o ya pasadas, y qué días se verá", () => {
  const hoy = new Date("2026-07-20T10:00:00Z");
  const a = (x: object) => avisosDelAvisoWeb([{ archivo: "public/aviso.json", datos: { texto: "Cerrado por vacaciones", ...x } }], hoy);
  assert.match(a({ desde: "2026-08-15", hasta: "2026-08-01" })[0].que, /al revés/);
  assert.match(a({ hasta: "2026-07-01" })[0].que, /ya ha pasado/);
  assert.match(a({ desde: "2026-08-01" })[0].que, /no tiene fecha de fin/);
  assert.deepEqual(a({ desde: "2026-08-01", hasta: "2026-08-15" }), []);
  assert.deepEqual(a({ texto: "", desde: "2026-08-15", hasta: "2026-08-01" }), []);
});

test("el aviso en un navegador: sale solo entre sus fechas, no ejecuta código y se puede cerrar", async () => {
  let datos: object = {};
  const s = createServer((req, res) => {
    if (req.url!.startsWith("/aviso.json")) return void res.end(JSON.stringify(datos));
    if (req.url === "/aviso.js") return void res.writeHead(200, { "Content-Type": "text/javascript" }).end(guionDelAviso("#c7f36b"));
    res.writeHead(200, { "Content-Type": "text/html" }).end("<!doctype html><html lang=es><body><h1>Web</h1><script src=/aviso.js defer></script></body></html>");
  });
  await new Promise<void>((ok) => s.listen(0, "127.0.0.1", ok));
  const navegador = await chromium.launch();
  try {
    const ver = async (dia: string, x: object) => {
      datos = x;
      const pagina = await navegador.newPage({ viewport: { width: 320, height: 600 } });
      await pagina.clock.setFixedTime(new Date(`${dia}T12:00:00`));
      const pedido = pagina.waitForResponse(/aviso\.json/);
      await pagina.goto(`http://127.0.0.1:${(s.address() as any).port}/`, { waitUntil: "load" });
      await pedido;
      await pagina.waitForTimeout(100);
      return pagina;
    };
    const vacaciones = { texto: "Cerrado <img src=x onerror=alert(1)>", desde: "2026-08-01", hasta: "2026-08-15", enlace: "javascript:alert(1)" };
    assert.equal(await (await ver("2026-07-31", vacaciones)).locator("#aviso-web").count(), 0);
    assert.equal(await (await ver("2026-08-16", vacaciones)).locator("#aviso-web").count(), 0);
    const ultimo = await ver("2026-08-15", vacaciones);
    assert.match(await ultimo.locator("#aviso-web p").innerText(), /^Cerrado <img src=x/);
    assert.equal(await ultimo.locator("#aviso-web a, #aviso-web img").count(), 0);
    assert.equal(await ultimo.evaluate(() => document.documentElement.scrollWidth), 320);
    await ultimo.getByRole("button", { name: "Cerrar el aviso" }).click();
    await ultimo.reload({ waitUntil: "load" });
    await ultimo.waitForTimeout(200);
    assert.equal(await ultimo.locator("#aviso-web").count(), 0);
    assert.equal(await (await ver("2026-08-02", { texto: "Oferta", enlace: "https://example.com" })).locator("#aviso-web a").getAttribute("href"), "https://example.com");
  } finally {
    await navegador.close();
    s.close();
  }
});

test("avisosDelAvisoWeb: a las 00:30 en España ya es el día siguiente (en hora universal, todavía no)", () => {
  const avisos = avisosDelAvisoWeb([{ archivo: "aviso.json", datos: { texto: "Cerrado", desde: "2026-07-01", hasta: "2026-07-14" } }], new Date("2026-07-14T22:30:00Z"));
  assert.match(avisos[0]?.que ?? "", /ya ha pasado/);
});
