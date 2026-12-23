// Pruebas de la idea 7 de la tercera ronda (npm test): idiomas desincronizados.
import { test } from "node:test";
import assert from "node:assert/strict";
import { versionesEnOtrosIdiomas, datosClave, avisosDeIdiomas } from "./idiomas.js";

test("versiones: carpeta por idioma, sufijo en el nombre y nada si no hay traducciones", () => {
  const todos = ["content/es/horario.md", "content/en/horario.md", "content/ca/horario.md", "blog/hola.es.md", "blog/hola.en.md", "otra/sola.md"];
  assert.deepEqual(versionesEnOtrosIdiomas("content/es/horario.md", todos), ["content/ca/horario.md", "content/en/horario.md"]);
  assert.deepEqual(versionesEnOtrosIdiomas("blog/hola.es.md", todos), ["blog/hola.en.md"]);
  assert.deepEqual(versionesEnOtrosIdiomas("otra/sola.md", todos), []);
});

test("datosClave: precios, horas, fechas, teléfonos y números sueltos; no las palabras", () => {
  assert.deepEqual(datosClave("Abrimos de 9:30 a 14:00, menú 12,50 € y tel. 612 345 678"), ["9:30", "14:00", "12,50", "612345678"]);
  assert.deepEqual(datosClave("Open from 9:30 to 14:00"), ["9:30", "14:00"]);
});

test("avisos: cambia el horario en español y en inglés sigue el viejo → aviso con el dato", () => {
  const a = avisosDeIdiomas(
    [{ etiqueta: "Horario (es) › Texto", archivo: "content/es/horario.md", ruta: ["body"], antes: "Abrimos de 9:30 a 14:00", despues: "Abrimos de 10:00 a 14:00" }],
    ["content/es/horario.md", "content/en/horario.md"],
    (f) => (f === "content/en/horario.md" ? { body: "Open from 9:30 to 14:00" } : {}),
  );
  assert.equal(a.length, 1);
  assert.equal(a[0].grave, false);
  assert.match(a[0].que, /9:30/);
  assert.match(a[0].que, /content\/en\/horario\.md/);
});

test("avisos: si la otra versión ya está al día, o el cambio no toca datos, no se avisa", () => {
  const leer = () => ({ body: "Open from 10:00 to 14:00" });
  assert.deepEqual(avisosDeIdiomas([{ etiqueta: "x", archivo: "content/es/horario.md", ruta: ["body"], antes: "De 9:30 a 14:00", despues: "De 10:00 a 14:00" }], ["content/es/horario.md", "content/en/horario.md"], leer), []);
  assert.deepEqual(avisosDeIdiomas([{ etiqueta: "x", archivo: "content/es/horario.md", ruta: ["body"], antes: "Hola", despues: "Hola a todos" }], ["content/es/horario.md", "content/en/horario.md"], () => ({ body: "Hi" })), []);
});

test("avisosDeIdiomas: el dato viejo «10» no se confunde con «100» o «2010» en la otra versión", () => {
  const cambios = [{ etiqueta: "Horario", archivo: "content/es/inicio.json", ruta: ["horario"], antes: "Abrimos a las 10", despues: "Abrimos a las 11" }];
  const otra = { horario: "We open at 11, since 2010, 100 seats" };
  assert.deepEqual(avisosDeIdiomas(cambios, ["content/es/inicio.json", "content/en/inicio.json"], () => otra), []);
});

test("avisosDeIdiomas: un precio con decimales («12.50») que sigue en la otra versión sí se avisa", () => {
  const cambios = [{ etiqueta: "Precio", archivo: "content/es/inicio.json", ruta: ["precio"], antes: "Menú: 12.50 €", despues: "Menú: 13.50 €" }];
  const otra = { precio: "Menu: 12.50 €" };
  assert.equal(avisosDeIdiomas(cambios, ["content/es/inicio.json", "content/en/inicio.json"], () => otra).length, 1);
});

// Caso real (web pública de un congreso, alemán e inglés, 2026-12-13): cada idioma es un archivo distinto
// del panel (src/_data/site.json y src/en/en.json), con los MISMOS campos (en el .pages.yml, un ancla YAML
// «&site_fields» que se repite), y el inglés metido dentro de un bloque «site». No hay carpeta por idioma
// ni sufijo, así que antes no se veía que eran versiones del mismo contenido. Datos inventados.
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { diferencias } from "./cambios.js";
import { gemelosDelPanel } from "./idiomas.js";
import { leerDatos } from "../cliente-torpe/datos.js";

const PANEL_CONGRESO = `content:
  - name: site_de
    label: Inhalte (DE)
    type: file
    path: src/_data/site.json
    format: json
    fields: &campos
      - { name: title, label: Título, type: string }
      - name: ponentes
        label: Ponentes
        type: object
        list: true
        fields:
          - { name: nombre, label: Nombre, type: string }
          - { name: hora, label: Hora, type: string }
  - name: site_en
    label: Inhalte (EN)
    type: file
    path: src/en/en.json
    format: json
    fields:
      - name: site
        label: Web
        type: object
        fields: *campos
`;

function congreso(horaDe: string, horaEn: string): string {
  const d = mkdtempSync(join(tmpdir(), "congreso-"));
  mkdirSync(join(d, "src/_data"), { recursive: true });
  mkdirSync(join(d, "src/en"), { recursive: true });
  writeFileSync(join(d, ".pages.yml"), PANEL_CONGRESO);
  writeFileSync(join(d, "src/_data/site.json"), JSON.stringify({ title: "Kongress", ponentes: [{ nombre: "Ana", hora: "10:00" }, { nombre: "Luis", hora: horaDe }] }));
  writeFileSync(join(d, "src/en/en.json"), JSON.stringify({ site: { title: "Congress", ponentes: [{ nombre: "Ana", hora: "10:00" }, { nombre: "Luis", hora: horaEn }] } }));
  return d;
}

test("gemelosDelPanel: dos archivos del panel con los mismos campos son versiones del mismo contenido (también dentro de un bloque)", () => {
  const antes = congreso("10:30", "10:30");
  const { archivos } = diferencias(antes, antes, ".pages.yml");
  const g = gemelosDelPanel(archivos);
  assert.deepEqual(g.get("src/_data/site.json"), [{ archivo: "src/en/en.json", etiqueta: "Inhalte (EN)", quitar: [], poner: ["site"] }]);
  assert.deepEqual(g.get("src/en/en.json"), [{ archivo: "src/_data/site.json", etiqueta: "Inhalte (DE)", quitar: ["site"], poner: [] }]);
});

test("avisos: cambia la hora de una ponencia en alemán y en inglés sigue la vieja → aviso (archivos distintos por idioma)", () => {
  const antes = congreso("10:30", "10:30");
  const despues = congreso("11:00", "10:30");
  const dif = diferencias(antes, despues, ".pages.yml");
  const leer = (f: string) => leerDatos(join(despues, f), "json");
  const a = avisosDeIdiomas(dif.cambios, dif.archivos.map((x) => x.archivo), leer, gemelosDelPanel(dif.archivos));
  assert.equal(a.length, 1);
  assert.match(a[0].que, /«10:30»/);
  assert.match(a[0].que, /Inhalte \(EN\)/);
  // y al revés: si se cambia también en inglés, no hay nada que avisar
  const bien = congreso("11:00", "11:00");
  const dif2 = diferencias(antes, bien, ".pages.yml");
  assert.equal(avisosDeIdiomas(dif2.cambios, dif2.archivos.map((x) => x.archivo), (f) => leerDatos(join(bien, f), "json"), gemelosDelPanel(dif2.archivos)).length, 0);
});

test("avisos: también dentro de una lista de textos que el panel cambia entera (párrafos del aviso legal, caso real)", () => {
  const a = avisosDeIdiomas(
    [{ etiqueta: "Inhalte (DE) › Impressum", archivo: "de.json", ruta: ["parrafos"], antes: ["Calle Mayor 15", "Tel. 600 000 001"], despues: ["Calle Mayor 17", "Tel. 600 000 001"] }],
    ["de.json", "en.json"],
    (f) => (f === "en.json" ? { parrafos: ["Main Street 15", "Phone 600 000 001"] } : {}),
    new Map([["de.json", [{ archivo: "en.json", etiqueta: "Inhalte (EN)", quitar: [], poner: [] }]]]),
  );
  assert.equal(a.length, 1);
  assert.match(a[0].que, /«15»/);
});

test("dos páginas sueltas con los mismos campos no son la misma en dos idiomas (webs nuevas, 23-12)", () => {
  const campos = [{ name: "title", type: "string" }, { name: "body", type: "rich-text" }] as any;
  const pagina = (archivo: string, etiqueta: string) => ({ archivo, etiqueta, campos, formato: "json" as any });
  assert.equal(gemelosDelPanel([pagina("de-prijs.md", "De Prijs"), pagina("de-stichting.md", "De Stichting")]).size, 0);
  assert.equal(gemelosDelPanel([pagina("web.json", "Contenido"), pagina("web-en.json", "Contenido (inglés)")]).size, 2);
});
