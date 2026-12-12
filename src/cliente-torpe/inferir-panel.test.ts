// Pruebas de «crear el panel de una web nueva a partir de sus datos» (idea 6 de la ronda 4).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import YAML from "yaml";
import { compararPaneles, inferirPanel, tipoDe } from "./inferir-panel.js";

test("tipoDe: reconoce foto, fecha, texto largo, sí/no, número y texto corto", () => {
  assert.equal(tipoDe(["img/cartel.jpg", "img/b.webp"]).type, "image");
  assert.equal(tipoDe(["2026-01-03", "2025-12-01"]).type, "date");
  assert.equal(tipoDe(["Una frase.\nY otra línea que hace el texto largo."]).type, "text");
  assert.equal(tipoDe([true, false]).type, "boolean");
  assert.equal(tipoDe([3, 5]).type, "number");
  assert.equal(tipoDe(["La roja"]).type, "string");
});

test("tipoDe: si solo hay unos pocos valores distintos que se repiten, es una lista para elegir", () => {
  const t = tipoDe(["Actualidad", "Artículos", "Actualidad", "Actualidad", "Artículos", "Actualidad"]);
  assert.equal(t.type, "select");
  assert.deepEqual(t.options?.values, ["Actualidad", "Artículos"]);
});

function web(): string {
  const d = mkdtempSync(join(tmpdir(), "inferir-"));
  mkdirSync(join(d, "datos"));
  mkdirSync(join(d, "img"));
  writeFileSync(join(d, "datos/noticias.json"), JSON.stringify([
    { titulo: "Uno", foto: "img/a.jpg", fecha: "2026-01-03", enlace: "" },
    { titulo: "Dos", foto: "img/b.jpg", fecha: "2026-01-01", enlace: "https://x.org" },
  ]));
  writeFileSync(join(d, "datos/camisetas.json"), JSON.stringify({ en_mano: "15 €", modelos: [{ nombre: "La roja", agotada: false }] }));
  writeFileSync(join(d, "package.json"), "{}");
  return d;
}

test("inferirPanel: un archivo que es una lista y otro con una lista dentro, con sus tipos y etiquetas", () => {
  const p = YAML.parse(inferirPanel(web()));
  assert.equal(p.media.input, "img");
  const noticias = p.content.find((c: any) => c.path === "datos/noticias.json");
  assert.equal(noticias.list, true);
  assert.equal(noticias.format, "json");
  const campo = (n: string) => noticias.fields.find((f: any) => f.name === n);
  assert.equal(campo("foto").type, "image");
  assert.equal(campo("fecha").type, "date");
  assert.equal(campo("titulo").required, true);
  assert.equal(campo("enlace").required, undefined, "si alguna vez está vacío, no es obligatorio");
  assert.equal(noticias.label, "Noticias");
  const modelos = p.content.find((c: any) => c.path === "datos/camisetas.json").fields.find((f: any) => f.name === "modelos");
  assert.equal(modelos.type, "object");
  assert.equal(modelos.list, true);
  assert.equal(modelos.fields.find((f: any) => f.name === "agotada").type, "boolean");
  assert.equal(p.content.find((c: any) => c.path === "datos/camisetas.json").fields.find((f: any) => f.name === "en_mano").label, "En mano");
});

test("compararPaneles: cuenta los campos del panel hecho a mano que también salen, y cuántos con el mismo tipo", () => {
  const aMano = YAML.stringify({ content: [{ name: "a", type: "file", path: "datos/a.json", fields: [{ name: "titulo", type: "string" }, { name: "cuerpo", type: "rich-text" }, { name: "foto", type: "image" }] }] });
  const generado = YAML.stringify({ content: [{ name: "a", type: "file", path: "datos/a.json", fields: [{ name: "titulo", type: "string" }, { name: "cuerpo", type: "text" }, { name: "otro", type: "string" }] }] });
  const c = compararPaneles(generado, aMano);
  assert.equal(c.aMano, 3);
  assert.equal(c.encontrados, 2);
  assert.equal(c.mismoTipo, 1);
  assert.equal(c.casiMismoTipo, 2, "texto largo y texto con formato se parecen");
  assert.equal(c.deMas, 1);
});

test("inferirPanel: una carpeta con varias entradas JSON del mismo tipo (proyectos) es una colección, no un archivo por entrada", () => {
  const d = mkdtempSync(join(tmpdir(), "inferir-col-"));
  mkdirSync(join(d, "content/projects"), { recursive: true });
  for (const n of ["a", "b", "c"]) writeFileSync(join(d, `content/projects/${n}.json`), JSON.stringify({ title: n, cover: `/img/${n}.jpg`, order: 1 }));
  const p = YAML.parse(inferirPanel(d));
  assert.equal(p.content.length, 1);
  assert.equal(p.content[0].type, "collection");
  assert.equal(p.content[0].path, "content/projects");
  assert.equal(p.content[0].format, "json");
  assert.equal(p.content[0].fields.find((f: any) => f.name === "cover").type, "image");
});
