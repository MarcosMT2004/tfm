// «Así quedaría tu web» (ronda 14, función 1).
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import { colores, contraste, ESTILOS } from "../../plantillas/web-nueva/diseno.mjs";
import { crearDesdeMaqueta, htmlDeLaMaqueta, maquetaDe, SECTORES } from "./maqueta.js";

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
