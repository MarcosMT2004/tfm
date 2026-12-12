// Pruebas del Guardián con el comprobador propio de la web (npm test): cuando ese comprobador frena un
// cambio, el Guardián dice qué campo es y qué hacer, en vez de enseñar el mensaje del script tal cual.
import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { diferencias } from "./cambios.js";
import { avisosDelComprobador, valoresDeCampo } from "./comprobador.js";
import { avisosDelDetector, escribirMensaje } from "./mensaje.js";

const CONSTRUIR = "npm run check && echo generar";

// La versión publicada: dos proyectos (a y b), con un comprobador que frena el orden repetido, el
// nombre que no coincide con el archivo y las fotos de más de 2 MB, y solo avisa a partir de 1 MB.
function publicada(): string {
  const dir = mkdtempSync(join(tmpdir(), "guardian-comprobador-"));
  mkdirSync(join(dir, "content/projects"), { recursive: true });
  mkdirSync(join(dir, "img"));
  writeFileSync(join(dir, "img/a.jpg"), Buffer.alloc(100));
  writeFileSync(join(dir, ".pages.yml"), `media: img
content:
  - name: projects
    label: Proyectos
    type: collection
    path: content/projects
    format: json
    fields:
      - { name: slug, label: Dirección, type: string }
      - { name: order, label: Orden, type: number }
      - { name: cover, label: Portada, type: image }
`);
  const entrada = (slug: string, order: number) => ({ slug, order, cover: "/img/a.jpg" });
  writeFileSync(join(dir, "content/projects/a.json"), JSON.stringify(entrada("a", 1)));
  writeFileSync(join(dir, "content/projects/b.json"), JSON.stringify(entrada("b", 2)));
  writeFileSync(join(dir, "package.json"), JSON.stringify({ scripts: { check: "node check.mjs" } }));
  writeFileSync(join(dir, "check.mjs"), `import fs from "node:fs";
const dir = "content/projects";
const avisoBytes = 1 * 1024 * 1024;
const maximoBytes = 2 * 1024 * 1024;
const orders = new Set();
const errors = [];
for (const file of fs.readdirSync(dir)) {
  const project = JSON.parse(fs.readFileSync(dir + "/" + file, "utf8"));
  if (\`\${project.slug}.json\` !== file) errors.push("nombre");
  if (orders.has(project.order)) errors.push("order repetido");
  orders.add(project.order);
  const size = fs.statSync(project.cover.slice(1)).size;
  if (size > maximoBytes) errors.push("foto grande");
  else if (size > avisoBytes) console.warn("aviso: foto algo grande");
}
if (errors.length) { console.error("内容检查失败 " + errors.join(", ")); process.exit(1); }
`);
  return dir;
}

function conCambio(antes: string, cambiar: (dir: string) => void): string {
  const despues = mkdtempSync(join(tmpdir(), "guardian-comprobador-despues-"));
  cpSync(antes, despues, { recursive: true });
  cambiar(despues);
  return despues;
}

const avisos = (antes: string, despues: string) => avisosDelComprobador(antes, despues, CONSTRUIR, diferencias(antes, despues, ".pages.yml"));

test("Guardián + comprobador propio: un orden repetido se explica con el campo y la otra entrada", () => {
  const antes = publicada();
  const despues = conCambio(antes, (d) => writeFileSync(join(d, "content/projects/b.json"), JSON.stringify({ slug: "b", order: 1, cover: "/img/a.jpg" })));
  assert.deepEqual(avisos(antes, despues), [
    { grave: true, donde: "Proyectos «b» › Orden", que: "pone «1», que ya usa Proyectos «a»; la web no admite dos iguales", hacer: "pon otro que no se repita" },
  ]);
});

test("Guardián + comprobador propio: cambiar el valor que da nombre al archivo se explica", () => {
  const antes = publicada();
  const despues = conCambio(antes, (d) => writeFileSync(join(d, "content/projects/b.json"), JSON.stringify({ slug: "otro", order: 2, cover: "/img/a.jpg" })));
  const [a] = avisos(antes, despues);
  assert.equal(a.donde, "Proyectos «b» › Dirección");
  assert.match(a.que, /tiene que coincidir con el nombre del archivo/);
  assert.match(a.hacer, /«b»/);
});

test("Guardián + comprobador propio: foto demasiado pesada, con el límite que de verdad frena (2 MB, no el aviso de 1 MB)", () => {
  const antes = publicada();
  const despues = conCambio(antes, (d) => writeFileSync(join(d, "img/a.jpg"), Buffer.alloc(3 * 1024 * 1024)));
  const lista = avisos(antes, despues);
  assert.equal(lista.length, 2); // la misma foto es la portada de a y de b
  assert.equal(lista[0].donde, "Proyectos «a» › Portada");
  assert.match(lista[0].que, /pesa 3\.0 MB y la web acepta como mucho 2MB/);
});

test("Guardián + comprobador propio: si el comprobador no frena (solo avisa), no dice nada", () => {
  const antes = publicada();
  const despues = conCambio(antes, (d) => writeFileSync(join(d, "img/a.jpg"), Buffer.alloc(1.5 * 1024 * 1024)));
  assert.deepEqual(avisos(antes, despues), []);
});

test("Mensaje: si ya se sabe qué campo frena, sobra el aviso genérico «la web no acepta los datos»", () => {
  const concreto = { grave: true, donde: "Proyectos «b» › Orden", que: "pone «1», que ya usa Proyectos «a»; la web no admite dos iguales", hacer: "pon otro que no se repita" };
  const generico = avisosDelDetector([{ tipo: "frenado", firma: "frenado: 内容检查失败", detalle: "" }], "", []);
  const m = escribirMensaje({ nombreWeb: "Prueba", cambios: [], entradasNuevas: [], entradasBorradas: [], fotosNuevas: [], fotosBorradas: [], avisos: [concreto, ...generico], problemas: [], log: "" });
  assert.equal(m.bloquea, true);
  assert.deepEqual(m.avisos.map((a) => a.donde), ["Proyectos «b» › Orden"]);
});

test("valoresDeCampo: en un archivo que es una lista entera, un valor por elemento", () => {
  const f = { archivo: "datos/noticias.json", formato: "json" as const, campos: [{ name: "titulo", label: "Título", type: "string" }], etiqueta: "Noticias" };
  assert.deepEqual(valoresDeCampo([{ titulo: "Uno" }, { titulo: "Dos" }], f, ["titulo"]).map((v) => [v.donde, v.valor]), [
    ["Noticias (nº 1) › Título", "Uno"],
    ["Noticias (nº 2) › Título", "Dos"],
  ]);
});
