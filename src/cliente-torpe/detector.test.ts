// Pruebas del detector (generar la web).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import { construir, mirarEnNavegador, paginasQueMirar, recursosRotos, servir, subcarpetaDe, tipoDePagina, unaVezPorPantalla } from "./detector.js";

test("construir: una web que no se genera (orden vacía) está lista al momento, sin ejecutar nada", async () => {
  const r = await construir("/carpeta-que-no-existe", "");
  assert.equal(r.ok, true);
});

test("construir: si falla a la primera, lo intenta otra vez (una web real fallaba sola 1 de cada 25 veces y se culpaba al cliente)", async () => {
  const dir = mkdtempSync(join(tmpdir(), "a-veces-"));
  // apunta cada intento en un archivo; «falla» dice en cuántos intentos seguidos se rompe
  const orden = (falla: number) => `node -e "const f=require('fs');f.appendFileSync('intentos','x');process.exit(f.readFileSync('intentos').length<=${falla}?1:0)"`;
  assert.equal((await construir(dir, orden(1))).ok, true);
  rmSync(join(dir, "intentos"));
  assert.equal((await construir(dir, orden(9))).ok, false);
  assert.equal(readFileSync(join(dir, "intentos"), "utf-8"), "xx", "dos intentos y no más");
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

test("una web publicada en una subcarpeta (usuario.github.io/taller/): sus fotos y estilos se encuentran (webs nuevas del 22-12)", async () => {
  const d = mkdtempSync(join(tmpdir(), "sub-"));
  writeFileSync(join(d, "foto.jpg"), "x");
  writeFileSync(join(d, "estilos.css"), "body{}");
  writeFileSync(join(d, "index.html"), '<link href="/taller/estilos.css"><img src="/taller/foto.jpg"><img src="/taller/no-esta.jpg"><img src="/foto.jpg">');
  assert.equal(subcarpetaDe(d), "taller");
  // la que no está, y la que se sale de la subcarpeta: en internet tampoco se vería
  assert.deepEqual(recursosRotos(d, ["index.html"]).map((p) => p.detalle), ["index.html → no-esta.jpg", "index.html → /foto.jpg"]);
  const { server, url } = await servir(d);
  assert.equal((await fetch(`${url}/taller/estilos.css`)).status, 200);
  assert.equal((await fetch(`${url}/taller/no-esta.jpg`)).status, 404);
  assert.equal((await fetch(`${url}/taller/`)).status, 200);
  server.close();

  // una web normal con una foto que falta no tiene subcarpeta: «img» sigue siendo una carpeta suya
  writeFileSync(join(d, "index.html"), '<link href="/estilos.css"><img src="/img/foto.jpg">');
  assert.equal(subcarpetaDe(d), "");
  assert.equal(recursosRotos(d, ["index.html"]).length, 1);
});

test("mirarEnNavegador: una foto que no existe con un «%» suelto en el nombre se cuenta y no cierra el Guardián", async () => {
  const d = mkdtempSync(join(tmpdir(), "tanto-"));
  writeFileSync(join(d, "index.html"), `<img alt="" src="/rebaja-100%.jpg">`);
  const { server, url } = await servir(d);
  const browser = await chromium.launch();
  try {
    const ps = await mirarEnNavegador(browser, url, ["index.html"]);
    assert.ok(ps.some((p) => p.tipo === "recurso-roto" && p.detalle.includes("rebaja-100%.jpg")), JSON.stringify(ps));
  } finally {
    await browser.close();
    server.close();
  }
});

test("servir: no entrega nada de fuera de la carpeta de la web", async () => {
  const d = mkdtempSync(join(tmpdir(), "fuera-"));
  mkdirSync(join(d, "web"));
  mkdirSync(join(d, "web-otra"));
  writeFileSync(join(d, "web/index.html"), "hola");
  writeFileSync(join(d, "secreto.txt"), "secreto");
  writeFileSync(join(d, "web-otra/secreto.txt"), "secreto");
  const { server, url } = await servir(join(d, "web"));
  try {
    assert.equal((await fetch(`${url}/`)).status, 200);
    assert.equal((await fetch(`${url}/..%2fsecreto.txt`)).status, 404);
    assert.equal((await fetch(`${url}/..%2fweb-otra%2fsecreto.txt`)).status, 404);
  } finally {
    server.close();
  }
});

test("tipoDePagina: noticias/feria.html y noticias/feria/index.html son del mismo tipo; una página suelta, no", () => {
  assert.equal(tipoDePagina("noticias/feria.html"), "noticias/*");
  assert.equal(tipoDePagina("noticias/feria/index.html"), "noticias/*");
  assert.equal(tipoDePagina("carta/index.html"), "carta/index.html");
  assert.equal(tipoDePagina("carta.html"), "carta.html");
});

test("mirarEnNavegador: el mismo error de JavaScript es el mismo aunque cambie el puerto (webs nuevas, 23-12)", async () => {
  const dir = mkdtempSync(join(tmpdir(), "torpe-puerto-"));
  writeFileSync(join(dir, "index.html"), "<p>Hola</p><script>throw new Error('no carga ' + location.origin + '/a.js')</script>");
  const browser = await chromium.launch();
  const firmas: string[] = [];
  for (let i = 0; i < 2; i++) {
    const { server, url } = await servir(dir);
    firmas.push((await mirarEnNavegador(browser, url, ["index.html"]))[0].firma);
    server.close();
  }
  await browser.close();
  assert.match(firmas[0], /no carga \/a\.js/);
  assert.equal(firmas[0], firmas[1]);
});

test("mirarEnNavegador: si no carga un programa de fuera (la red falla), lo que falta por él no es un error del cliente (webs nuevas, 24-12)", async () => {
  const dir = mkdtempSync(join(tmpdir(), "red-"));
  writeFileSync(join(dir, "index.html"), `<script src="http://no-existe.invalid/hljs.js"></script><script>hljs.highlightAll()</script><script>throw new Error("fallo propio")</script>`);
  writeFileSync(join(dir, "otra.html"), `<script>galeria.abrir()</script>`);
  const s = await servir(dir);
  const browser = await chromium.launch();
  try {
    const ps = await mirarEnNavegador(browser, s.url, ["index.html", "otra.html"]);
    assert.deepEqual([...new Set(ps.filter((p) => p.tipo === "error-js").map((p) => p.detalle))], ["fallo propio", "galeria is not defined"]);
  } finally { await browser.close(); s.server.close(); }
});

test("las fotos que prepara el alojamiento al vuelo (Netlify, Vercel, Cloudflare) no están en la carpeta y no son un archivo roto (webs nuevas, 24-12)", async () => {
  const dir = mkdtempSync(join(tmpdir(), "vuelo-"));
  writeFileSync(join(dir, "index.html"), `<img src="/.netlify/images?url=/a.jpg"><img src="/_vercel/image?url=a.jpg"><img src="/cdn-cgi/image/width=80/a.jpg"><img src="/falta.jpg">`);
  assert.deepEqual(recursosRotos(dir, ["index.html"]).map((p) => p.detalle), ["index.html → falta.jpg"]);
  const { server, url } = await servir(dir);
  const browser = await chromium.launch();
  try {
    const ps = await mirarEnNavegador(browser, url, ["index.html"]);
    assert.deepEqual([...new Set(ps.filter((p) => p.tipo === "recurso-roto").map((p) => p.detalle))], ["index.html → falta.jpg"]);
  } finally { await browser.close(); server.close(); }
});

test("mirarEnNavegador: un adorno que ya se sale no tapa al texto que se sale (Tierra Llana, 23-12)", async () => {
  const dir = mkdtempSync(join(tmpdir(), "torpe-adorno-"));
  const punto = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
  writeFileSync(join(dir, "index.html"), `<body style="overflow-x:clip"><p class="gris">${"m".repeat(90)}</p><img class="deco" src="${punto}" style="position:absolute;left:350px;width:200px;height:20px"></body>`);
  const { server, url } = await servir(dir);
  const browser = await chromium.launch();
  const movil = (await mirarEnNavegador(browser, url, ["index.html"])).filter((p) => p.tipo === "se-sale" && /movil/.test(p.firma));
  await browser.close();
  server.close();
  assert.deepEqual(movil.map((p) => p.firma.match(/\((.*)\)/)![1]).sort(), ["img.deco", "p.gris"]);
});

test("unaVezPorPantalla: de lo que se sale en una página se nombra lo que ha escrito el cliente, no el texto de otro", () => {
  const p = (que: string, texto: string) => ({ tipo: "se-sale", firma: `se-sale: index.html en movil (${que})`, detalle: `9px fuera de la pantalla · index.html · «${texto}»` });
  const [otro, suyo] = [p("p.cita", "Nadie te preguntó"), p("h3.titulo", "Supercalifragilístico")];
  assert.deepEqual(unaVezPorPantalla([otro, suyo], ["Supercalifragilístico"]), [suyo]);
  assert.deepEqual(unaVezPorPantalla([otro, suyo]), [otro]);
  const escritorio = { ...suyo, firma: "se-sale: index.html en ordenador (h3.titulo)" };
  assert.deepEqual(unaVezPorPantalla([otro, suyo, escritorio], ["Supercalifragilístico"]), [suyo, escritorio]);
});

test("mirarEnNavegador: si un texto largo ensancha la columna, se nombra ese y no los que solo tienen la caja ancha (Tierra Llana, 23-12)", async () => {
  const dir = mkdtempSync(join(tmpdir(), "torpe-columna-"));
  writeFileSync(join(dir, "index.html"), `<body style="overflow-x:clip"><div style="display:grid"><h3>${"m".repeat(90)}</h3><h3>Sin testigos</h3><p>Lo último</p></div></body>`);
  const { server, url } = await servir(dir);
  const browser = await chromium.launch();
  const movil = (await mirarEnNavegador(browser, url, ["index.html"])).filter((p) => p.tipo === "se-sale" && /movil/.test(p.firma));
  await browser.close();
  server.close();
  assert.equal(movil.length, 1);
  assert.match(movil[0].detalle, /«mmmm/);
});

test("mirarEnNavegador: una sección que corta lo que sobra no esconde un título cortado; unos puntos suspensivos sí son a propósito", async () => {
  const largo = "Superextraordinariamentebonitoyespectacularmentelarguisimo";
  const casos = {
    "ancha.html": `<section style="overflow-x:clip"><div style="display:grid"><a><h3 style="font-size:27px">${largo}</h3></a></div></section>`, // la columna se ensancha
    "fija.html": `<section style="overflow:hidden"><div><h3 style="font-size:27px">${largo}</h3></div></section>`, // el texto se sale de su caja
    "puntos.html": `<section><h3 style="font-size:27px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${largo}</h3></section>`,
  };
  const dir = mkdtempSync(join(tmpdir(), "torpe-seccion-"));
  for (const [f, html] of Object.entries(casos)) writeFileSync(join(dir, f), `<body style="margin:0">${html}</body>`);
  const { server, url } = await servir(dir);
  const browser = await chromium.launch();
  const ps = await mirarEnNavegador(browser, url, Object.keys(casos));
  await browser.close();
  server.close();
  assert.deepEqual(ps.filter((p) => p.tipo === "se-sale" && /movil/.test(p.firma)).map((p) => p.firma.match(/: (\S+)/)![1]), ["ancha.html", "fija.html"]);
});

test("recursosRotos: un archivo con «&» en el nombre existe aunque el HTML lo escriba en código, y «//fotos/x.jpg» es una barra de más (webs nuevas, 23-12)", () => {
  const d = mkdtempSync(join(tmpdir(), "signos-"));
  writeFileSync(join(d, "Pan_&_vino.pdf"), "x");
  writeFileSync(join(d, "index.html"), '<a href="Pan_&amp;_vino.pdf">Carta</a><img src="//cdn.ejemplo.net/a.jpg">');
  assert.deepEqual(recursosRotos(d, ["index.html"]), []);
  writeFileSync(join(d, "index.html"), '<img src="//fotos/x.jpg">');
  assert.equal(recursosRotos(d, ["index.html"]).length, 1);
});
