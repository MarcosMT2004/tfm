// Pruebas de cómo se cuenta lo que ha cambiado el cliente.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { cambioCorto, diferencias } from "./cambios.js";

const PANEL = `content:
  - name: noticias
    label: Novedades
    type: file
    path: datos/noticias.json
    format: json
    list: true
    fields:
      - { name: titulo, label: Título, type: string }
      - { name: foto, label: Foto, type: image }
`;

function web(noticias: object[]): string {
  const d = mkdtempSync(join(tmpdir(), "cambios-"));
  mkdirSync(join(d, "datos"));
  writeFileSync(join(d, ".pages.yml"), PANEL);
  writeFileSync(join(d, "datos/noticias.json"), JSON.stringify(noticias));
  return d;
}

test("diferencias: en un archivo que es una lista entera («list: true», como Tierra Llana) se dice qué campo de qué elemento cambió", () => {
  const antes = web([{ titulo: "Uno", foto: "img/a.jpg" }, { titulo: "Dos", foto: "img/b.jpg" }]);
  const despues = web([{ titulo: "Uno", foto: "img/nueva.jpg" }, { titulo: "Dos", foto: "img/b.jpg" }]);
  const { cambios } = diferencias(antes, despues, ".pages.yml");
  assert.equal(cambios.length, 1);
  assert.equal(cambios[0].etiqueta, "Novedades (nº 1) › Foto");
  assert.deepEqual(cambios[0].ruta, [0, "foto"]);
  assert.equal(cambios[0].def?.type, "image");
});

test("cambioCorto: en un texto largo enseña el trozo donde cambia, no el principio (que es igual)", () => {
  const antes = "Durante tres días las asociaciones mostrarán y venderán sus productos en la plaza mayor del pueblo.";
  const despues = "Durante tres días las asociaciones mostrarán y venderán sus productos en la plaza nueva del pueblo.";
  const [a, d] = cambioCorto(antes, despues);
  assert.notEqual(a, d);
  assert.match(a, /mayor/);
  assert.match(d, /nueva/);
  assert.match(a, /^«…/);
});

test("cambioCorto: los textos cortos y los que no son texto salen como siempre", () => {
  assert.deepEqual(cambioCorto("600 123 456", "600 123 457"), ["«600 123 456»", "«600 123 457»"]);
  assert.deepEqual(cambioCorto(undefined, 3), ["(nada)", "«3»"]);
});

const PANEL_PAGINAS = `content:
  - name: paginas
    label: Páginas
    type: collection
    path: paginas
    format: yaml-frontmatter
    fields:
      - { name: title, label: Título, type: string }
      - { name: body, label: Texto, type: rich-text }
`;

function webPaginas(paginas: Record<string, string>): string {
  const d = mkdtempSync(join(tmpdir(), "renombrar-"));
  mkdirSync(join(d, "paginas"));
  writeFileSync(join(d, ".pages.yml"), PANEL_PAGINAS);
  for (const [f, t] of Object.entries(paginas)) writeFileSync(join(d, "paginas", f), t);
  return d;
}

test("diferencias: cambiar el nombre de una entrada (Rename en Pages CMS) no cuenta todos sus campos como nuevos", () => {
  const entorno = "---\ntitle: Los alrededores\n---\nUn paseo por el pueblo.\n";
  const otra = "---\ntitle: Contacto\n---\nEscríbenos.\n";
  const antes = webPaginas({ "entorno.md": entorno, "contacto.md": otra });
  const despues = webPaginas({ "alrededores.md": entorno, "contacto.md": otra });
  const dif = diferencias(antes, despues, ".pages.yml");
  assert.deepEqual(dif.renombradas, [{ de: "paginas/entorno.md", a: "paginas/alrededores.md" }]);
  assert.equal(dif.cambios.length, 0); // mismo contenido: solo ha cambiado el nombre
  // siguen como nueva y borrada (el archivo viejo hay que quitarlo de la copia al generar)
  assert.deepEqual(dif.entradasNuevas, ["paginas/alrededores.md"]);
  assert.deepEqual(dif.entradasBorradas, ["paginas/entorno.md"]);
});

test("diferencias: borrar una entrada y crear otra distinta no es cambiar el nombre", () => {
  const antes = webPaginas({ "a.md": "---\ntitle: Fiestas de agosto\n---\nProgramación completa.\n" });
  const despues = webPaginas({ "b.md": "---\ntitle: Horario de la piscina\n---\nDe 11 a 20 h.\n" });
  const dif = diferencias(antes, despues, ".pages.yml");
  assert.deepEqual(dif.renombradas, []);
  assert.ok(dif.cambios.length >= 2);
});

test("diferencias: el panel nombra un archivo que no existe (webs nuevas, 22-12): no se cae, y si el cliente lo crea se ve", () => {
  const [antes, despues] = [mkdtempSync(join(tmpdir(), "ca-")), mkdtempSync(join(tmpdir(), "cd-"))];
  const panel = "content:\n  - { name: a, label: Carta, type: file, path: carta.json, fields: [{ name: t, label: Texto, type: string }] }\n";
  for (const d of [antes, despues]) writeFileSync(join(d, ".pages.yml"), panel);
  assert.deepEqual(diferencias(antes, despues, ".pages.yml").cambios, []);
  writeFileSync(join(despues, "carta.json"), '{"t":"Hola"}');
  assert.equal(diferencias(antes, despues, ".pages.yml").cambios[0].etiqueta, "Carta › Texto");
});
