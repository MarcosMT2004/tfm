// Pruebas de la «Mudanza» (ronda 9, función 2), con dos webs de mentira servidas en este ordenador.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { casar, leerPagina, lineasDeRedireccion, recorrer, recorrerArchivo, type PaginaWeb } from "./mudanza.js";

const p = (ruta: string, titulo: string, texto = ""): PaginaWeb => ({ ruta, titulo, texto });

test("casar: por la dirección, por el texto y por lo que significa el nombre", () => {
  const vieja = [
    p("/", "Bar Pepe"),
    p("/contact/", "Contact", "Llámanos cuando quieras"),
    p("/la-carta-2019/", "Nuestra carta", "Gazpacho manchego, pisto con huevo, migas ruleras, gachas y cordero asado"),
    p("/aviso-legal/", "Aviso legal", "titular de la web"),
    p("/hola-mundo/", "¡Hola mundo!", "Bienvenido a WordPress. Esta es tu primera entrada"),
  ];
  const nueva = [p("/", "Bar Pepe"), p("/contacto", "Contacto y reservas", "Teléfono y mapa"), p("/carta", "Carta", "Gazpacho manchego, pisto con huevo, migas ruleras, gachas dulces y cordero"), p("/aviso-legal", "Aviso legal", "titular")];
  assert.deepEqual(casar(vieja, nueva).map((r) => [r.de, r.a, r.seguridad]), [
    ["/", "/", "igual"],
    ["/contact/", "/contacto", "seguro"],
    ["/la-carta-2019/", "/carta", "seguro"],
    ["/aviso-legal/", "/aviso-legal", "igual"],
    ["/hola-mundo/", undefined, "ninguna"],
  ]);
});

test("casar: el menú y el pie, que salen en todas, no hacen que se parezcan", () => {
  const menu = "Inicio Obras Contacto Teléfono Calle Mayor Madridejos Toledo todos los derechos reservados";
  const vieja = [p("/", "Taller", menu), p("/barnices", "Barnices", `${menu} barniz al agua`), p("/historia-del-abuelo", "El abuelo", `${menu} nació en 1920 y aprendió con su padre`)];
  const nueva = [p("/", "Taller", menu), p("/obras", "Obras", `${menu} mesas sillas armarios`), p("/barniz", "Barnices", `${menu} barniz al agua`)];
  const r = casar(vieja, nueva);
  assert.equal(r[1].a, "/barniz");
  assert.equal(r[2].a, undefined);
});

test("lineasDeRedireccion: con y sin barra final, sin repetir y sin mandar una página a sí misma", () => {
  assert.equal(lineasDeRedireccion([{ de: "/contact/", a: "/contacto" }, { de: "/contact", a: "/contacto" }, { de: "/caña vieja", a: "/carta" }, { de: "/carta", a: "/carta" }, { de: "/x", a: "" }]), "/contact /contacto 301\n/contact/ /contacto 301\n/ca%C3%B1a%20vieja /carta 301\n/ca%C3%B1a%20vieja/ /carta 301\n");
});

test("leerPagina: título y texto sin código, y las direcciones con «?» se dejan", () => {
  const l = leerPagina("/a", "<title>Hola &amp; adiós</title><script>var x='no'</script><style>.no{}</style><h1>Uno</h1><p>dos</p>");
  assert.deepEqual([l.titulo, l.texto], ["Hola & adiós", "Uno dos"]);
});

test("recorrer: sigue los enlaces y el sitemap, sin salirse de la web ni bajarse fotos", async () => {
  const web: Record<string, string> = { "/": '<title>I</title><a href="/uno">1</a><a href="/foto.jpg">f</a><a href="https://otra.es/x">o</a><a href="/uno?p=2">q</a>', "/uno": '<title>U</title><a href="/dos/">2</a>', "/dos/": "<title>D</title>", "/suelta": "<title>S</title>" };
  const pedidas: string[] = [];
  const s = createServer((q, r) => {
    pedidas.push(q.url!);
    if (q.url === "/sitemap.xml") return void r.end(`<urlset><url><loc>http://127.0.0.1:${(s.address() as AddressInfo).port}/suelta</loc></url></urlset>`);
    if (!web[q.url!]) return void r.writeHead(404).end();
    r.writeHead(200, { "content-type": "text/html" }).end(web[q.url!]);
  }).listen(0, "127.0.0.1");
  await new Promise((ok) => s.once("listening", ok));
  try {
    const r = await recorrer(`http://127.0.0.1:${(s.address() as AddressInfo).port}/`);
    assert.deepEqual(r.map((x) => x.ruta).sort(), ["/", "/dos/", "/suelta", "/uno"]);
    assert.ok(!pedidas.includes("/foto.jpg"));
  } finally {
    s.close();
  }
});

test("recorrerArchivo: si la web vieja ya no está, se leen las copias de archive.org", async () => {
  const pedir = async (u: string) => (u.includes("/cdx/") ? new Response(JSON.stringify([["original", "timestamp"], ["http://www.x.es:80/", "20240101"], ["https://x.es/carta/", "20240102"], ["https://x.es/carta/?replytocom=3", "20240103"], ["https://x.es/a.css", "20240103"]])) : new Response(`<title>${u.includes("carta") ? "Carta" : "Inicio"}</title>`));
  const r = await recorrerArchivo("https://x.es", () => {}, pedir);
  assert.deepEqual(r.map((x) => [x.ruta, x.titulo]), [["/", "Inicio"], ["/carta/", "Carta"]]);
});

test("leerPagina: las tildes escritas como «&oacute;» o «&#xF3;» se leen bien, y un código imposible no la para", () => {
  assert.equal(leerPagina("/a", "<title>Habitaci&oacute;n &#xF3;ptima &#99999999;</title>").titulo, "Habitación óptima &#99999999;");
});
