// Pruebas de poner el aviso con fechas en una web (ronda 8, función 3).
import { test } from "node:test";
import assert from "node:assert/strict";
import { archivosDelAviso } from "./poner-aviso.js";
import { archivosDeContenido } from "./contenido-web.js";

const web = (textos: Record<string, string>, salida: string, panel = "media: img\ncontent:\n  - name: a\n    type: file\n    path: a.json\n") => ({
  archivos: Object.entries(textos).map(([ruta, t]) => ({ ruta, bytes: t.length, sha: "x" })),
  salida,
  panel,
  color: "#123456",
  leer: async (rutas: string[]) => new Map(rutas.map((r) => [r, textos[r]])),
});

test("archivosDelAviso: en una web hecha a mano, una línea en cada página, el aviso vacío y la sección del panel", async () => {
  const r = await archivosDelAviso(web({ "index.html": "<body></body>", "otra.html": "<body></body>", "node_modules/x/y.html": "<body></body>", "trozo.html": "<p></p>" }, "."));
  assert.deepEqual(r.paginas, ["index.html", "otra.html"]);
  assert.deepEqual([...r.archivos.keys()].sort(), [".pages.yml", "aviso.js", "aviso.json", "index.html", "otra.html"]);
  assert.match(r.archivos.get("aviso.js")!.toString(), /COLOR = "#123456"/);
});

test("archivosDelAviso: si la web se genera, cambia la plantilla y no lo generado", async () => {
  const r = await archivosDelAviso(web({ "src/layouts/Base.astro": "<body></body>", "dist/index.html": "<body></body>", "public/x.ico": "" }, "dist"));
  assert.deepEqual(r.paginas, ["src/layouts/Base.astro"]);
  assert.ok(r.archivos.has("public/aviso.json"));
});

test("archivosDelAviso: dice por qué no puede", async () => {
  await assert.rejects(archivosDelAviso(web({ "index.html": "<p></p>" }, ".")), /<\/body>/);
  await assert.rejects(archivosDelAviso(web({ "index.html": "<body></body>" }, ".", "content:\n  - name: aviso\n")), /ya tiene/);
});

test("archivosDeContenido: lo que edita el panel, y nada más", () => {
  const panel = { content: [{ type: "file", path: "/datos/a.json" }, { type: "collection", path: "noticias" }, { type: "file", path: "no-esta.json" }] };
  assert.deepEqual(archivosDeContenido(panel, ["datos/a.json", "noticias/uno.md", "noticias/foto.jpg", "noticias/borradores/x.md", "index.html"]), ["datos/a.json", "noticias/uno.md"]);
});
