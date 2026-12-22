// Pruebas de «Ponerle panel a una web» (ronda 10, función 1).
import { test } from "node:test";
import assert from "node:assert/strict";
import { arbol, igualesParaElNavegador } from "./html.js";
import { aTexto, panelizar } from "./extraer.js";
import { aHtml, pintar } from "../../plantillas/con-panel/build.mjs";

const pagina = (cuerpo: string, titulo = "Bar Pepe") => `<!doctype html>\n<html lang="es"><head><title>${titulo}</title><meta name="description" content="Tapas &amp; vino"></head><body>${cuerpo}</body></html>`;
const dePaginas = (o: Record<string, string>) => panelizar(new Map(Object.entries(o)));
/** Lo que garantiza todo: con los datos sin tocar, la web sale igual que era. */
const saleIgual = (r: ReturnType<typeof panelizar>, original: Record<string, string>) => {
  for (const [ruta, html] of Object.entries(original)) assert.ok(igualesParaElNavegador(html, pintar(r.plantillas.get(ruta)!, { ...r.datos[ruta], general: r.general })), ruta);
};

test("árbol: cierra solo lo que HTML deja sin cerrar y no se mete en los scripts", () => {
  const a = arbol('<ul><li>uno<li>dos</ul><script>if (a < b) "<p>"</script><p>tres<div>x</div>');
  assert.deepEqual(a.hijos.map((h) => h.tag), ["ul", "script", "p", "div"]);
  assert.equal(a.hijos[0].hijos.length, 2);
});

test("texto con formato: ida y vuelta", () => {
  for (const [html, texto] of [["Hola <strong>mundo</strong>", "Hola **mundo**"], ["Lunes<br>Martes", "Lunes\nMartes"], ['Ver <a href="carta.html">la carta</a>', "Ver [la carta](carta.html)"], ["Pan &amp; vino &copy;", "Pan & vino ©"]] as const) {
    assert.equal(aTexto(html), texto);
    assert.equal(aTexto(aHtml(texto)), texto);
  }
  assert.equal(aTexto('uno <span class="rojo">dos</span>'), undefined); // el color se perdería: no vale
  assert.equal(aTexto("2 * 3 * 4"), undefined); // un asterisco suelto saldría en cursiva
});

test("campos: títulos, textos, fotos, teléfono y lo de Google; el menú y los formularios se quedan en el código", () => {
  const web = { "index.html": pagina('<nav><a href="/">Inicio</a></nav><header><h1>Bar Pepe</h1><img src="img/a.jpg" alt="La barra"></header><section id="contacto"><h2>Ven</h2><p>Calle Mayor 1</p><a class="boton" href="tel:+34600000000">Llamar</a><form><label>Nombre</label></form></section>') };
  const r = dePaginas(web);
  assert.deepEqual(r.datos["index.html"], {
    google: { titulo: "Bar Pepe", descripcion: "Tapas & vino" },
    portada: { titulo: "Bar Pepe", foto: "img/a.jpg", foto_descripcion: "La barra" },
    contacto: { titulo: "Ven", texto: "Calle Mayor 1", boton: "Llamar", boton_enlace: "tel:+34600000000" },
  });
  saleIgual(r, web);
});

test("listas: las tarjetas iguales son una lista (también dentro de otra) y el cliente puede añadir", () => {
  const plato = (n: string, p: string) => `<li class="plato"><b>${n}</b><span class="precio">${p}</span></li>`;
  const web = { "index.html": pagina(`<section><h2>Carta</h2><div class="grupo"><h3>Fríos</h3><ul>\n  ${plato("Gazpacho", "6 €")}\n  ${plato("Pisto", "8 €")}\n</ul></div><div class="grupo"><h3>Postres</h3><ul>\n  ${plato("Flan", "3 €")}\n  ${plato("Arroz", "4 €")}\n  ${plato("Queso", "5 €")}\n</ul></div></section>`) };
  const r = dePaginas(web);
  const carta = (r.datos["index.html"] as any).carta;
  assert.equal(carta.lista.length, 2);
  assert.deepEqual(carta.lista[1].lista.map((x: any) => x.precio), ["3 €", "4 €", "5 €"]);
  saleIgual(r, web);
  carta.lista[0].lista.push({ titulo: "Ajo <blanco>", precio: "7 €" });
  assert.match(pintar(r.plantillas.get("index.html")!, r.datos["index.html"]), /<b>Ajo &lt;blanco&gt;<\/b><span class="precio">7 €<\/span><\/li>\n<\/ul>/);
});

test("lo que se repite en todas las páginas se escribe una vez", () => {
  const pie = '<footer><p>Calle Mayor 1</p></footer>';
  const web = { "index.html": pagina(`<main><h1>Uno</h1></main>${pie}`), "carta.html": pagina(`<main><h1>Dos</h1></main>${pie}`, "Carta") };
  const r = dePaginas(web);
  assert.deepEqual(r.general, { pie: { texto: "Calle Mayor 1" } });
  assert.equal((r.datos["carta.html"] as any).pie, undefined);
  saleIgual(r, web);
});

test("fotos de una página en una carpeta: el panel guarda siempre la ruta desde la raíz", () => {
  const web = { "blog/uno.html": pagina('<main><img src="../img/a.jpg" alt="Una"></main>') };
  const r = dePaginas(web);
  assert.equal((r.datos["blog/uno.html"] as any).principal.foto, "img/a.jpg");
  saleIgual(r, web);
});

test("título con una palabra de color: cada trozo es un campo y el color sigue", () => {
  const web = { "index.html": pagina('<main><h1>Se lee <span class="rojo">en papel</span></h1></main>') };
  const r = dePaginas(web);
  assert.deepEqual((r.datos["index.html"] as any).principal, { titulo: "Se lee", titulo_2: "en papel" });
  saleIgual(r, web);
});

test("un enlace peligroso escrito en el panel no se ejecuta", () => {
  assert.equal(pintar('<a href="{{@e}}">', { e: "javascript:alert(1)" }), '<a href="#">');
  assert.doesNotMatch(aHtml("[x](javascript:alert(1))"), /href="javascript/);
  assert.equal(aHtml('<img onerror="a">'), "&lt;img onerror=&quot;a&quot;&gt;");
});

test("panel: cada página con sus apartados, y las listas con su nombre", () => {
  const r = dePaginas({ "index.html": pagina('<main><h1>Uno</h1><ul><li><h3>Pan</h3><img src="img/a.jpg" alt="Pan" width="40" height="30"></li><li><h3>Vino</h3><img src="img/b.jpg" alt="Vino" width="20" height="30"></li></ul></main>') });
  assert.deepEqual(r.panel.media, { input: "img", output: "img" });
  const c = r.panel.content[0];
  assert.deepEqual([c.name, c.label, c.path, c.type, c.format], ["index", "Portada", "datos/index.json", "file", "json"]);
  const lista = c.fields.find((f: any) => f.name === "principal").fields.find((f: any) => f.type === "object");
  assert.equal(lista.list.collapsible.summary, "{titulo}");
  assert.equal(lista.fields[3].hidden, true); // el ancho de cada foto: del diseño
  assert.deepEqual(lista.fields.map((f: any) => [f.name, f.type]), [["titulo", "string"], ["foto", "image"], ["foto_descripcion", "string"], ["_1", "string"]]);
});

test("adornos, logo y enlaces del menú no son campos", () => {
  const web = { "index.html": pagina('<header><a href="#c">Saltar</a><a href="/">Bar</a><img src="img/logo.png" alt="Bar"><img src="img/raya.png" alt=""></header>') };
  const r = dePaginas(web);
  assert.deepEqual(Object.keys(r.datos["index.html"]), ["google"]);
  saleIgual(r, web);
});

test("tarjetas con distinto icono: siguen siendo una lista, y una nueva sale con el icono de la primera", () => {
  const web = { "index.html": pagina('<main><div class="uno"><i class="bi-gem"></i><h3>Uno</h3></div>\n<div class="uno"><i class="bi-sol"></i><h3>Dos</h3></div></main>') };
  const r = dePaginas(web);
  saleIgual(r, web);
  const d = (r.datos["index.html"] as any).principal;
  assert.deepEqual(d.lista, [{ titulo: "Uno", _1: "bi-gem" }, { titulo: "Dos", _1: "bi-sol" }]);
  d.lista.push({ titulo: "Tres" });
  assert.match(pintar(r.plantillas.get("index.html")!, r.datos["index.html"]), /bi-gem"><\/i><h3>Tres/);
});

test("lo que abre cada uno su ventana (#ventana2) no es una lista: al añadir otro, abriría la de al lado", () => {
  const web = { "index.html": pagina('<main><a href="#v1"><img src="img/a.jpg" alt="A"></a><a href="#v2"><img src="img/b.jpg" alt="B"></a></main>') };
  const r = dePaginas(web);
  assert.equal((r.datos["index.html"] as any).principal?.lista, undefined);
  saleIgual(r, web);
});
