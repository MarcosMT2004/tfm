// Pruebas de la mejora 4 (npm test): cuando el Guardián frena un cambio, el aviso dice al cliente dónde está
// el campo en su panel y adjunta un dibujo del panel con ese campo marcado en rojo.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { formularioDe, htmlDelPanel, pasosEnElPanel } from "./foto-panel.js";
import type { ArchivoDeDatos } from "./cambios.js";

const PINTURA: ArchivoDeDatos = {
  archivo: "datos/pintura.json",
  formato: "json",
  etiqueta: "Pintura",
  campos: [
    { name: "intro", label: "Texto de entrada", type: "text" },
    {
      name: "series",
      label: "Series",
      type: "object",
      list: true,
      fields: [
        { name: "titulo", label: "Título de la serie", type: "string", required: true },
        { name: "anio", label: "Año", type: "number" },
        { name: "portada", label: "Foto de portada", type: "image" },
        { name: "visible", label: "¿Se ve en la web?", type: "boolean" },
      ],
    },
  ],
};
const DATOS = { intro: "Óleos y acrílicos", series: [{ titulo: "Mar", anio: 2024, portada: "/img/mar.jpg", visible: true }, { titulo: "", anio: 2025.5, portada: "/img/x.jpg", visible: false }] };

test("pasosEnElPanel: el camino dentro del panel, con los nombres que ve el cliente", () => {
  assert.equal(pasosEnElPanel("Pintura › Series (nº 2) › Título de la serie"), "En tu panel, abre **Pintura** → **Series (nº 2)** → campo **Título de la serie**");
  assert.equal(pasosEnElPanel("Teléfono"), "En tu panel, busca el campo **Teléfono**");
});

test("formularioDe: los campos del mismo bloque, en el orden del panel, con el que falla marcado", () => {
  const f = formularioDe(PINTURA, DATOS, ["series", 1, "anio"], "tiene que ser un número entero, sin decimales");
  assert.deepEqual(f.migas, ["Pintura", "Series (nº 2)"]);
  assert.deepEqual(f.campos.map((c) => c.etiqueta), ["Título de la serie", "Año", "Foto de portada", "¿Se ve en la web?"]);
  const marcado = f.campos.find((c) => c.marcado)!;
  assert.equal(marcado.etiqueta, "Año");
  assert.equal(marcado.valor, "2025.5");
  assert.equal(f.nota, "tiene que ser un número entero, sin decimales");
  assert.equal(f.campos.find((c) => c.etiqueta === "Título de la serie")!.valor, ""); // vacío se enseña vacío
  assert.equal(f.campos.find((c) => c.etiqueta === "¿Se ve en la web?")!.valor, "No");
  assert.equal(f.campos.find((c) => c.etiqueta === "Foto de portada")!.valor, "x.jpg"); // la foto, por su nombre
});

test("formularioDe: un campo de arriba del todo (sin lista) enseña la sección entera", () => {
  const f = formularioDe(PINTURA, DATOS, ["intro"], "está vacío");
  assert.deepEqual(f.migas, ["Pintura"]);
  assert.deepEqual(f.campos.map((c) => c.etiqueta), ["Texto de entrada", "Series"]);
  assert.equal(f.campos.find((c) => c.etiqueta === "Series")!.valor, "2 elementos");
});

test("htmlDelPanel: escapa lo que escribió el cliente (no se ejecuta) y marca el campo con su nota", () => {
  const f = formularioDe(PINTURA, { ...DATOS, intro: "<script>alert(1)</script>" }, ["intro"], "lleva código");
  const html = htmlDelPanel(f);
  assert.ok(!html.includes("<script>alert"));
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /class="campo marcado"/);
  assert.match(html, /lleva código/);
});

test("fotoDelPanel: hace la imagen del panel (PNG) con el navegador", async () => {
  const { fotoDelPanel } = await import("./foto-panel.js");
  const d = mkdtempSync(join(tmpdir(), "foto-panel-"));
  const png = join(d, "panel.png");
  await fotoDelPanel(htmlDelPanel(formularioDe(PINTURA, DATOS, ["series", 1, "anio"], "tiene que ser un número entero")), png);
  assert.ok(existsSync(png));
  assert.ok(statSync(png).size > 5000, "la imagen debería tener algo dibujado");
});

test("campoADibujar: el primer aviso grave con campo; también un campo que falta, buscado por su nombre", async () => {
  const { campoADibujar } = await import("./foto-panel.js");
  const cambio = { archivo: "datos/pintura.json", formato: "json" as const, ruta: ["series", 1, "anio"], etiqueta: "Pintura › Series (nº 2) › Año", antes: 2025, despues: 2025.5 };
  const general = { grave: true, general: true, donde: "los cambios de esta vez", que: "no se genera", hacer: "x" };
  const conCampo = { grave: true, donde: "Pintura › Series (nº 2) › Año", que: "tiene que ser un número entero", hacer: "x" };
  assert.deepEqual(campoADibujar([general, conCampo], [cambio], [PINTURA])?.ruta, ["series", 1, "anio"]);
  const falta = { grave: true, donde: "Pintura › Texto de entrada", que: "es obligatorio y está vacío", hacer: "x" };
  assert.deepEqual(campoADibujar([falta], [], [PINTURA])?.ruta, ["intro"]);
  assert.equal(campoADibujar([general], [cambio], [PINTURA]), undefined);
});

test("escribirMensaje: cada aviso grave de un campo dice dónde está en el panel", async () => {
  const { escribirMensaje } = await import("./mensaje.js");
  const m = escribirMensaje({ nombreWeb: "Víctor", cambios: [], entradasNuevas: [], entradasBorradas: [], fotosNuevas: [], fotosBorradas: [], problemas: [], log: "", avisos: [{ grave: true, donde: "Pintura › Series (nº 2) › Año", que: "tiene que ser un número entero, sin decimales", hacer: "quita los decimales" }] });
  assert.match(m.texto, /📍 En tu panel, abre \*\*Pintura\*\* → \*\*Series \(nº 2\)\*\* → campo \*\*Año\*\*/);
});
