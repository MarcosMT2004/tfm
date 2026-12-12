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

// ---- 12-12 (noche): fallos vistos al probarlo con 7 webs nuevas que no se usaron para hacerlo ----

test("tipoDe: una fecha con hora y zona horaria («2026-11-25T00:00:00-06:00») también es fecha", () => {
  assert.equal(tipoDe(["2026-11-25T00:00:00-06:00", "2023-12-09T00:00:00+01:00"]).type, "date");
});

test("inferirPanel: una carpeta de contenido con una sola entrada Markdown ya es una colección", () => {
  const d = mkdtempSync(join(tmpdir(), "inferir-"));
  mkdirSync(join(d, "src/content/proyectos"), { recursive: true });
  writeFileSync(join(d, "src/content/proyectos/primero.md"), "---\ntitle: Vestido\ncover: /img/a.jpg\n---\nTexto");
  const p = YAML.parse(inferirPanel(d));
  const c = p.content.find((x: any) => x.path === "src/content/proyectos");
  assert.equal(c?.type, "collection");
  assert.deepEqual(c.fields.map((f: any) => f.name), ["title", "cover", "body"]);
});

test("inferirPanel: páginas Markdown que no se parecen entre sí van cada una por separado, no como colección", () => {
  const d = mkdtempSync(join(tmpdir(), "inferir-"));
  mkdirSync(join(d, "src/content/pages"), { recursive: true });
  writeFileSync(join(d, "src/content/pages/contact.md"), "---\ntitle: Contacto\nphone: '600'\nemail: a@b.c\n---\n");
  writeFileSync(join(d, "src/content/pages/home.md"), "---\nsubtitle: Hola\nlogo: /img/l.png\nblurb: Algo\n---\n");
  const p = YAML.parse(inferirPanel(d));
  const contacto = p.content.find((x: any) => x.path === "src/content/pages/contact.md");
  assert.equal(contacto?.type, "file");
  assert.equal(contacto.format, "yaml-frontmatter");
  assert.deepEqual(contacto.fields.map((f: any) => f.name), ["title", "phone", "email", "body"]);
  assert.ok(!p.content.some((x: any) => x.path === "src/content/pages"));
});

test("inferirPanel: un archivo de datos estropeado (JSON con comentarios, cabecera mal escrita) se salta sin romper todo", () => {
  const d = mkdtempSync(join(tmpdir(), "inferir-"));
  mkdirSync(join(d, "datos"));
  writeFileSync(join(d, "datos/bueno.json"), JSON.stringify({ titulo: "Hola" }));
  writeFileSync(join(d, "datos/roto.json"), '{ "a": 1, // comentario\n}');
  writeFileSync(join(d, "datos/roto.md"), "---\ntitulo: [sin cerrar\n---\nTexto");
  const p = YAML.parse(inferirPanel(d));
  assert.ok(p.content.some((x: any) => x.path === "datos/bueno.json"));
  assert.ok(!p.content.some((x: any) => x.path === "datos/roto.json"));
});

test("inferirPanel: un archivo de datos fuera de las carpetas de siempre cuenta si el código de la web lo importa", () => {
  // como business.json en la plantilla de negocio de Astro (lo importa src/config/business.ts)
  const d = mkdtempSync(join(tmpdir(), "inferir-"));
  mkdirSync(join(d, "src/config"), { recursive: true });
  writeFileSync(join(d, "business.json"), JSON.stringify({ name: "Panadería Rosa", contact: { email: "hola@rosa.es" } }));
  writeFileSync(join(d, "package.json"), "{}");
  writeFileSync(join(d, "src/config/business.ts"), 'import BUSINESS from "../../business.json" with { type: "json" };\nimport pkg from "../../package.json";\nexport default BUSINESS;');
  const p = YAML.parse(inferirPanel(d));
  assert.deepEqual(p.content.map((x: any) => x.path), ["business.json"]);
  assert.deepEqual(p.content[0].fields.map((f: any) => f.name), ["name", "contact"]);
});
