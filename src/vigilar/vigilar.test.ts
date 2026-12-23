// Pruebas de la mejora 3 de la segunda tanda (2026-12-16): vigilar las webs publicadas cada día.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { enlacesInternos, formularios, informeVigilancia, paginasDelSitemap } from "./vigilar.js";

const BASE = "https://panaderia.example/";

test("paginasDelSitemap: las direcciones de la propia web, sin repetir y como mucho las que se pidan", () => {
  const xml = `<urlset><url><loc>https://panaderia.example/</loc></url><url><loc>https://panaderia.example/carta</loc></url>
    <url><loc>https://otra.example/x</loc></url><url><loc>https://panaderia.example/carta</loc></url><url><loc>https://panaderia.example/contacto</loc></url></urlset>`;
  assert.deepEqual(paginasDelSitemap(xml, BASE, 2), ["https://panaderia.example/", "https://panaderia.example/carta"]);
});

test("enlacesInternos: páginas de la propia web (sin anclas, correos ni archivos de estilo)", () => {
  const html = `<a href="/carta">Carta</a><a href="#arriba">↑</a><a href="mailto:a@b.es">correo</a><a href="https://otra.example/">fuera</a>
    <a href="contacto.html#mapa">Contacto</a><link href="/css/estilo.css" rel="stylesheet"><a href="/carta">otra vez</a>`;
  assert.deepEqual(enlacesInternos(html, BASE), ["https://panaderia.example/carta", "https://panaderia.example/contacto.html"]);
});

test("formularios: a dónde envía cada uno; sin dirección, lo envía la propia página (JavaScript)", () => {
  const html = `<form action="https://formspree.io/f/abc" method="POST"><input name="x"></form><form id="b"><input></form><form action="/gracias" method="post"></form>`;
  assert.deepEqual(formularios(html, BASE), [
    { accion: "https://formspree.io/f/abc", metodo: "post" },
    { accion: undefined, metodo: "get" },
    { accion: "https://panaderia.example/gracias", metodo: "post" },
  ]);
});

test("informeVigilancia: primero lo que falla; dice qué hacer en palabras normales", () => {
  const md = informeVigilancia(
    [
      { nombre: "Panadería", url: BASE, paginas: 5, mirado: { enlaces: 12, formularios: 1, candado: 80 }, avisos: [], segundos: 3 },
      { nombre: "Tienda", url: "https://tienda.example/", paginas: 1, avisos: [{ grave: true, que: "la portada no responde (error 503)" }, { grave: false, que: "un enlace a otra web ya no funciona: https://x.example/ (da error 404)" }], segundos: 4 },
    ],
    new Date("2026-12-17T06:00:00Z"),
  );
  assert.match(md, /^# ⛔ 1 de 2 webs tienen algo mal/m);
  assert.ok(md.indexOf("Tienda") < md.indexOf("Panadería"), "la que falla va primero");
  assert.match(md, /- ⛔ La portada no responde \(error 503\)/);
  assert.match(md, /✅ Panadería: todo bien \(5 páginas, 12 enlaces, 1 formulario, candado para 80 días\)/);
});

test("vigilarWeb: contra una web de mentira: página rota, formulario que no lleva a ningún sitio y lo que va bien", async () => {
  const { vigilarWeb } = await import("./vigilar.js");
  const server = createServer((req, res) => {
    const u = req.url!;
    const html = (b: string) => (res.writeHead(200, { "Content-Type": "text/html" }), res.end(`<!doctype html><html><body>${b}</body></html>`));
    if (u === "/") return html(`<a href="/carta">Carta</a><a href="/vieja">Vieja</a><form action="/no-existe" method="post"></form>`);
    if (u === "/carta") return html("Carta");
    if (u === "/sitemap.xml") return res.writeHead(404).end();
    res.writeHead(404).end("no");
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  try {
    const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
    const r = await vigilarWeb({ nombre: "Prueba", url }, { sinCertificado: true });
    const graves = r.avisos.filter((a) => a.grave).map((a) => a.que);
    assert.ok(graves.some((q) => /\/vieja.*error 404/.test(q)), graves.join(" | "));
    assert.ok(graves.some((q) => /formulario.*\/no-existe/.test(q)), graves.join(" | "));
    assert.equal(r.paginas, 2, "portada y carta (la vieja da error)");
    assert.equal(r.mirado?.formularios, 1);
  } finally {
    server.close();
  }
});

test("vigilarWeb (ronda 6): página de cuenta suspendida, frases que faltan y anuncios caducados", async () => {
  const { vigilarWeb } = await import("./vigilar.js");
  let portada = `<h1>Bar Pepe</h1><a href="/agenda">Agenda</a><a href="tel:+34600000000">Llamar</a>`;
  const server = createServer((req, res) => {
    const u = req.url!;
    const html = (b: string) => (res.writeHead(200, { "Content-Type": "text/html" }), res.end(`<!doctype html><html><body>${b}</body></html>`));
    if (u === "/") return html(portada);
    if (u === "/agenda") return html("<p>Próximo concierto: sábado 23 de enero en la terraza. ¡Te esperamos!</p>");
    res.writeHead(404).end("no");
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  try {
    const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
    const hoy = new Date("2027-02-10T08:00:00Z");
    const r = await vigilarWeb({ nombre: "Bar Pepe", url, frases: ["Bar Pepe", "tel:", "Reservar"] }, { sinCertificado: true, hoy });
    assert.deepEqual(r.avisos.filter((a) => a.grave).map((a) => a.que), ["ya no sale «Reservar» en ninguna página de la web"]);
    assert.match(r.avisos.find((a) => !a.grave)!.que, /^en \/agenda, la web anuncia «Próximo concierto: sábado 23 de enero en la terraza\.» y el 23 de enero de 2027 ya pasó$/);
    portada = "<title>Account Suspended</title><p>This account has been suspended.</p>";
    const caida = await vigilarWeb({ nombre: "Bar Pepe", url }, { sinCertificado: true, hoy });
    assert.match(caida.avisos[0].que, /la portada es una página del alojamiento \(«Account Suspended»\), no tu web/);
    assert.equal(caida.avisos[0].grave, true);
  } finally {
    server.close();
  }
});

test("con y sin «www» es la misma web: los enlaces completos a la otra forma también son páginas suyas", () => {
  const html = '<a href="https://www.panaderia.example/carta">Carta</a><a href="https://otra.example/">Otra</a>';
  assert.deepEqual(enlacesInternos(html, BASE), ["https://panaderia.example/carta"]);
  assert.deepEqual(paginasDelSitemap("<loc>https://www.panaderia.example/</loc><loc>https://panaderia.example/</loc>", BASE), ["https://panaderia.example/"]);
});

test("formularios: una dirección mal escrita no para la vigilancia de las demás webs", () => {
  assert.deepEqual(formularios('<form action="https://"></form><form action="/enviar"></form>', BASE).map((f) => f.accion), ["https://", "https://panaderia.example/enviar"]);
});
