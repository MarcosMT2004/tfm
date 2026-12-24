// «Así quedaría tu web» (ronda 14, función 1).
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import { colores, contraste, ESTILOS } from "../../plantillas/web-nueva/diseno.mjs";
import { fallosDelPanel } from "../limites-panel.js";
import { crearDesdeMaqueta, htmlDeLaMaqueta, leerServicios, maquetaDe, SECTORES } from "./maqueta.js";

test("con solo el nombre y el pueblo sale una maqueta entera, con ejemplos de su sector y avisando de que lo son", () => {
  const m = maquetaDe({ sector: "bar", nombre: "Casa Remedios", lugar: "Segorbe" });
  const h = htmlDeLaMaqueta(m);
  assert.equal(m.datos.lema, "Bar en Segorbe");
  assert.match(h, /<h1>Casa Remedios<\/h1>[^]*Croquetas de la casa[^]*8 €/);
  assert.match(h, /class="boceto">Boceto/);
  assert.match(h, /noindex/);
  assert.doesNotMatch(h, /url\(\/|src="\/|href="\/css/, "es un solo archivo: no pide nada de fuera");
});

test("los servicios se escriben uno por línea, con el precio detrás; lo que se pega con código sale como texto", () => {
  const m = maquetaDe({ sector: "bar", nombre: "<b>Bar</b>", servicios: "Corte de pelo, 15 €\nColor - desde 38\nPan con tomate y ajo\nMenú 2 personas" });
  assert.deepEqual(m.datos.servicios, [{ nombre: "Corte de pelo", precio: "15 €" }, { nombre: "Color", precio: "desde 38 €" }, { nombre: "Pan con tomate y ajo" }, { nombre: "Menú 2 personas" }]);
  assert.match(htmlDeLaMaqueta(m), /<h1>&lt;b&gt;Bar/);
});

test("sea cual sea el color del negocio, las letras se leen (4,5 a 1)", () => {
  for (const color of ["#ffffff", "#000000", "#ffee00", "#ff0000", "#808080", "#00aaff", ...Object.values(SECTORES).map((s) => s.color)]) {
    const c = colores(color);
    assert.ok(contraste(c.marca, c.encima) >= 4.5, `${color} de fondo`);
    assert.ok(contraste(c.texto, "#f7f1e5") >= 4.5, `${color} de letra`);
  }
});

test("los tres estilos se ven enteros en móvil y ordenador, también con un nombre largo", async () => {
  const b = await chromium.launch();
  try {
    for (const estilo of ESTILOS)
      for (const width of [320, 390, 1280]) {
        const p = await b.newPage({ viewport: { width, height: 800 } });
        await p.setContent(htmlDeLaMaqueta(maquetaDe({ sector: "salud", estilo, nombre: "Otorrinolaringología Villarreal", lugar: "Castellón de la Plana", servicios: "Electroencefalografía pediátrica, 1.250,00 €" })));
        const r = await p.evaluate(() => ({ sale: document.documentElement.scrollWidth - innerWidth, alto: document.querySelector("h1")!.getBoundingClientRect().height / parseFloat(getComputedStyle(document.querySelector("h1")!).lineHeight) }));
        assert.ok(r.sale <= 0, `${estilo} a ${width}: se sale ${r.sale}`);
        assert.ok(r.alto < 2.2, `${estilo} a ${width}: el nombre se parte (${r.alto.toFixed(1)} líneas)`);
        await p.close();
      }
  } finally {
    await b.close();
  }
});

test("si dice que sí, la maqueta pasa a ser su web: mismos textos y diseño, con panel y Guardián, y se genera", () => {
  const d = join(mkdtempSync(join(tmpdir(), "maqueta-")), "web");
  const foto = readFileSync("plantillas/web-nueva/img/subidas/portada.jpg");
  crearDesdeMaqueta(maquetaDe({ sector: "peluqueria", nombre: "Peluquería Amparo", telefono: "600 000 000" }, ["a", "b"]), [foto, foto], d);
  execFileSync(process.execPath, ["build.mjs"], { cwd: d });
  const h = readFileSync(join(d, "dist/index.html"), "utf-8");
  assert.match(h, /data-estilo="fino"[^]*<h1>Peluquería Amparo<\/h1>[^]*Corte y peinado/);
  assert.match(h, /src="\/img\/subidas\/foto-2\.jpg"/);
  assert.doesNotMatch(h, /class="boceto"/);
  for (const f of ["dist/fuentes/marcellus.woff2", ".pages.yml", ".github/workflows/guardian.yml"]) assert.ok(existsSync(join(d, f)), f);
});

// Lo que salió en el ensayo de un encargo entero (24-12): una carta como la manda un restaurante, copiada tal cual
const CARTA = `ENTRANTES
Croquetas de jamón (6 uds.)   8,50€
Ensalada de tomate y ventresca - 11 €
Tabla de quesos de la zona 14,50
Pan de ajo con queso: 5€
PIZZAS
Margarita 9,50 €
Cuatro quesos 12€
Picante con sobrasada y miel ... 12,50 €
BRASA
Chuletón de vaca madurada (precio por kilo) 48 €/kg
Verduras a la brasa 10 €
POSTRES
Tarta de queso casera 5,50 €`;

test("la carta copiada de un mensaje sale con sus precios y sus apartados", () => {
  const s = leerServicios(CARTA);
  assert.deepEqual(s.map((x) => `${x.apartado}|${x.nombre}|${x.precio}`), [
    "Entrantes|Croquetas de jamón (6 uds.)|8,50 €",
    "Entrantes|Ensalada de tomate y ventresca|11 €",
    "Entrantes|Tabla de quesos de la zona|14,50 €",
    "Entrantes|Pan de ajo con queso|5 €",
    "Pizzas|Margarita|9,50 €",
    "Pizzas|Cuatro quesos|12 €",
    "Pizzas|Picante con sobrasada y miel|12,50 €",
    "Brasa|Chuletón de vaca madurada (precio por kilo)|48 €/kg",
    "Brasa|Verduras a la brasa|10 €",
    "Postres|Tarta de queso casera|5,50 €",
  ]);
});

test("un número que no es el precio se queda en el nombre", () => {
  const uno = (t: string) => leerServicios(t).map((x) => [x.nombre, x.precio]);
  assert.deepEqual(uno("Corte,15\nCerveza 1,5"), [["Corte", "15 €"], ["Cerveza 1,5", undefined]]);
  assert.deepEqual(uno("Menú 2 personas 30 €"), [["Menú 2 personas", "30 €"]]);
  assert.deepEqual(uno("Coca-Cola 33 cl 2 €"), [["Coca-Cola 33 cl", "2 €"]]);
  assert.deepEqual(uno("Ribera, 2019"), [["Ribera, 2019", undefined]]);
  assert.deepEqual(uno("Ribera 2019 15 €"), [["Ribera 2019", "15 €"]]);
  assert.deepEqual(uno("Croquetas 5 € / 8,50 €"), [["Croquetas", "5 € / 8,50 €"]]);
  assert.deepEqual(uno("• Flan 4'50€"), [["Flan", "4,50 €"]]);
  assert.deepEqual(uno("Cocina completa desde 1.250,00 euros"), [["Cocina completa", "desde 1.250,00 €"]]);
  assert.deepEqual(uno("REVISIÓN\nFRENOS"), [["REVISIÓN", undefined], ["FRENOS", undefined]], "si todo va en mayúsculas no hay títulos");
});

test("un título en minúsculas se reconoce si va detrás de una línea en blanco o acaba en dos puntos", () => {
  assert.deepEqual(leerServicios("Entrantes\nCroquetas 8 €\n\nPostres\nFlan 4 €").map((x) => x.apartado), ["Entrantes", "Postres"]);
  assert.deepEqual(leerServicios("Bebidas:\nAgua 2 €").map((x) => x.apartado), ["Bebidas"]);
});

test("la carta entera cabe: no se pierde ninguna línea y la web sale agrupada", () => {
  const larga = Array.from({ length: 45 }, (_, i) => `Plato número ${i + 1} ${i + 1} €`).join("\n");
  assert.equal(maquetaDe({ sector: "bar", nombre: "x", servicios: larga }).datos.servicios?.length, 45);
  const h = htmlDeLaMaqueta(maquetaDe({ sector: "bar", nombre: "Casa Retama", servicios: CARTA }));
  assert.match(h, /<h3 class="grupo">Pizzas<\/h3>[^]*Margarita[^]*<h3 class="grupo">Brasa/);
});

test("la web convertida cumple los límites de su propio panel: el cliente puede guardar desde el primer día", () => {
  const d = join(mkdtempSync(join(tmpdir(), "maqueta-")), "web");
  crearDesdeMaqueta(maquetaDe({ sector: "bar", nombre: "Casa Retama", telefono: "600 000 000", whatsapp: "si", instagram: "@casaretama", servicios: CARTA, horario: "Lunes cerrado\r\nMartes a domingo" }), [], d);
  assert.deepEqual(fallosDelPanel(d, ".pages.yml"), []);
  const datos = JSON.parse(readFileSync(join(d, "datos/inicio.json"), "utf-8"));
  assert.equal(datos.enlace_contacto, "https://wa.me/34600000000");
  assert.equal(datos.instagram, "https://www.instagram.com/casaretama");
  assert.equal(datos.horario, "Lunes cerrado\nMartes a domingo");
  assert.match(readFileSync(join(d, ".pages.yml"), "utf-8"), /name: servicios\n\s+label: La carta\n/);
});

test("si algo no cabe en el panel, se dice qué es en vez de crear una web que no se puede guardar", () => {
  const d = join(mkdtempSync(join(tmpdir(), "maqueta-")), "web");
  assert.throws(() => crearDesdeMaqueta(maquetaDe({ sector: "bar", nombre: "x", servicios: `${"Plato larguísimo ".repeat(6)} 9 €` }), [], d), /La carta.*caben 60/);
  assert.ok(!existsSync(d), "no deja la web a medias");
});
