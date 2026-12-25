// Código metido desde el panel (revisión de seguridad del 25-12-2026).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { avisosDePeligro, avisosDeSubidas } from "./codigo-peligroso.js";

const web = (texto: string) => new Map([["index.html", `<html><head><script>const menu = 1;</script></head><body><p>${texto}</p><form action="/enviar"></form></body></html>`]]);
const mirar = (despues: any, pagina = web(String(despues)), archivo = "datos/inicio.json") =>
  avisosDePeligro({ cambios: [{ archivo, etiqueta: "Portada › Texto", antes: "Hola", despues }], antes: web("Hola"), despues: pagina });

test("peligro: un programa, un enlace que ejecuta, un formulario a otra web o una redirección frenan", async () => {
  for (const t of [
    '<script src="https://otra.example/a.js"></script>',
    "<script>console.log(1)</script>",
    '<img src="/a.jpg" onload="console.log(1)">',
    '<a href="javascript:console.log(1)">carta</a>',
    '<a href="&#106;avascript:console.log(1)">carta</a>',
    '<form action="https://otra.example/"><input></form>',
    '<meta http-equiv="refresh" content="0;url=https://otra.example/">',
  ]) {
    const a = await mirar(`Hola ${t}`);
    assert.deepEqual(a.map((x) => [x.grave, x.donde]), [[true, "Portada › Texto"]], t);
  }
});

test("peligro: en una lista de textos también se ve", async () => {
  assert.equal((await mirar(["Uno", "<script>console.log(1)</script>"], web("Uno <script>console.log(1)</script>"))).length, 1);
});

test("peligro: lo normal no frena (negrita, enlaces, vídeo, publicación insertada, código que solo se lee)", async () => {
  for (const t of [
    "<b>Hola</b>",
    'Mira <a href="https://otra.example/carta">la carta</a>',
    '<iframe src="https://www.youtube-nocookie.com/embed/abc"></iframe>',
    '<blockquote class="instagram-media"></blockquote><script async src="//www.instagram.com/embed.js"></script>',
    "La descripción: javascript: fácil, y el «on» = encendido",
  ])
    assert.deepEqual(await mirar(t), [], t);
  // la web lo escapa: se lee como texto y no se ejecuta (de eso avisa comido.ts)
  assert.deepEqual(await mirar("<script>console.log(1)</script>", web("&lt;script&gt;console.log(1)&lt;/script&gt;")), []);
});

test("peligro: los programas de la propia web no cuentan, aunque lleven dentro el texto del cliente", async () => {
  const pagina = new Map([["index.html", `<body><script>const datos = {"t":"<b>Adiós</b>"};</script></body>`]]);
  assert.deepEqual(await mirar("<b>Adiós</b>", pagina), []);
});

test("peligro: una orden para el generador frena sin mirar la página; una llave normal, no", async () => {
  assert.equal((await mirar("Hola {{ x.constructor }}", new Map())).length, 1);
  assert.equal((await mirar("Hola {process.env.HOME}", new Map(), "noticias/a.mdx")).length, 1);
  assert.deepEqual(await mirar("Hola {{ nombre }} {% youtube abc %}", new Map()), []);
  assert.deepEqual(await mirar("Un ejemplo: `{process.env.HOME}`", new Map(), "noticias/a.mdx"), []);
  assert.deepEqual(await mirar("Hola {process.env.HOME}", new Map()), [], "fuera de .mdx son solo letras");
});

test("subidas: una página o un dibujo con programa frenan; una foto, un PDF o un dibujo normal, no", () => {
  const d = mkdtempSync(join(tmpdir(), "subidas-"));
  try {
    for (const x of ["antes/img", "despues/img/sub"]) mkdirSync(join(d, x), { recursive: true });
    const pon = (f: string, t: string) => writeFileSync(join(d, f), t);
    pon("antes/img/viejo.html", "x");
    pon("despues/img/viejo.html", "x"); // ya estaba
    pon("despues/img/logo.svg", "<svg><path d='M0 0'/></svg>");
    pon("despues/img/carta.pdf", "%PDF");
    assert.deepEqual(avisosDeSubidas(join(d, "antes"), join(d, "despues"), ["img"]), []);
    pon("despues/img/sub/entrar.html", "<h1>Entra</h1>");
    pon("despues/img/dibujo.svg", "<svg onload='console.log(1)'/>");
    assert.deepEqual(avisosDeSubidas(join(d, "antes"), join(d, "despues"), ["img"]).map((a) => a.donde).sort(), ["Archivo «dibujo.svg»", "Archivo «entrar.html»"]);
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});
