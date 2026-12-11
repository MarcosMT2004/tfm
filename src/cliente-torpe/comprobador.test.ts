// Pruebas del lector de comprobadores propios de la web (npm test).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buscarComprobadores, leerComprobador, reglasDelComprobador } from "./comprobador.js";
import { leerPanel } from "./panel.js";

// Un comprobador como el del Portfolio (mason2048/photography-portfolio-template), recortado.
const CODIGO = `
const contentDirectory = path.join(root, "content/projects");
const requiredFields = ["title", "slug", "order"];
const allowedLayouts = new Set(["full", "wide"]);
const warnedImageBytes = 2 * 1024 * 1024;
const maximumImageBytes = 5 * 1024 * 1024;
const slugs = new Set();
for (const file of files) {
  let project;
  project = JSON.parse(await fs.readFile(path.join(contentDirectory, file), "utf8"));
  if (!/^[a-z0-9-]+$/.test(project.slug || "")) errors.push("slug");
  if (\`\${project.slug}.json\` !== file) errors.push("nombre");
  if (slugs.has(project.slug)) errors.push("slug repetido");
  slugs.add(project.slug);
  if (!Array.isArray(project.photos) || project.photos.length === 0) errors.push("min");
  if (project.photos.length > 15) errors.push("max");
  for (const [index, photo] of project.photos.entries()) {
    if (!photo.alt) errors.push("alt");
    if (!allowedLayouts.has(photo.layout)) errors.push("layout");
  }
}
`;

test("buscarComprobadores: encuentra el script propio que se ejecuta antes de generar, no el generador", () => {
  const dir = mkdtempSync(join(tmpdir(), "comprobador-"));
  mkdirSync(join(dir, "scripts"));
  writeFileSync(join(dir, "scripts/validate-content.mjs"), CODIGO);
  writeFileSync(join(dir, "package.json"), JSON.stringify({ scripts: { "check:content": "node scripts/validate-content.mjs", build: "eleventy" } }));
  const c = buscarComprobadores(dir, "npm run check:content && npm run build");
  assert.deepEqual(c.map((x) => [x.archivo, x.orden]), [["scripts/validate-content.mjs", "npm run check:content"]]);
});

test("buscarComprobadores: una web sin comprobador propio no da nada", () => {
  const dir = mkdtempSync(join(tmpdir(), "comprobador-"));
  writeFileSync(join(dir, "package.json"), JSON.stringify({ scripts: { build: "astro build" } }));
  assert.deepEqual(buscarComprobadores(dir, "npm run build"), []);
});

test("leerComprobador: saca las reglas del código, con el campo y la línea", () => {
  const pistas = leerComprobador(CODIGO).map((p) => `${p.nombres.join(".")}|${p.clave}|${JSON.stringify(p.valor ?? null)}`).sort();
  assert.deepEqual(pistas, [
    "order|required|true",
    "photos.alt|required|true",
    "photos.layout|valores|[\"full\",\"wide\"]",
    "photos|list.max|15",
    "photos|list.min|1",
    "slug|igual-al-archivo|null",
    "slug|pattern|\"^[a-z0-9-]+$\"",
    "slug|required|true",
    "slug|unico|null",
    "title|required|true",
    "|maxsize|\"2MB\"",
    "|maxsize|\"5MB\"",
  ]);
  const alt = leerComprobador(CODIGO).find((p) => p.nombres.join(".") === "photos.alt")!;
  assert.equal(alt.linea, 18);
});

// Una web mínima con panel, dos entradas y un comprobador propio, para confirmar reglas de verdad.
function webDePrueba(): string {
  const dir = mkdtempSync(join(tmpdir(), "comprobador-web-"));
  mkdirSync(join(dir, "content/projects"), { recursive: true });
  mkdirSync(join(dir, "img"));
  writeFileSync(join(dir, "img/a.jpg"), Buffer.alloc(100));
  writeFileSync(join(dir, ".pages.yml"), `media: img
content:
  - name: projects
    type: collection
    path: content/projects
    format: json
    fields:
      - { name: title, type: string, required: true }
      - { name: slug, type: string }
      - { name: order, type: number }
      - name: photos
        type: object
        list: true
        fields:
          - { name: image, type: image }
`);
  const entrada = (slug: string, order: number) => ({ title: slug.toUpperCase(), slug, order, photos: [{ image: "/img/a.jpg" }] });
  writeFileSync(join(dir, "content/projects/a.json"), JSON.stringify(entrada("a", 1)));
  writeFileSync(join(dir, "content/projects/b.json"), JSON.stringify(entrada("b", 2)));
  writeFileSync(join(dir, "package.json"), JSON.stringify({ scripts: { check: "node check.mjs" } }));
  writeFileSync(join(dir, "check.mjs"), `import fs from "node:fs";
const dir = "content/projects";
const requiredFields = ["title", "slug"];
const avisoBytes = 1 * 1024 * 1024;
const maximoBytes = 2 * 1024 * 1024;
const orders = new Set();
const errors = [];
for (const file of fs.readdirSync(dir)) {
  const project = JSON.parse(fs.readFileSync(dir + "/" + file, "utf8"));
  for (const f of requiredFields) if (project[f] === undefined || project[f] === "") errors.push(f);
  if (!/^[a-z0-9-]+$/.test(project.slug || "")) errors.push("slug");
  if (orders.has(project.order)) errors.push("order repetido");
  orders.add(project.order);
  if (project.photos.length > 3) errors.push("max");
  for (const photo of project.photos) {
    const size = fs.statSync(photo.image.slice(1)).size;
    if (size > maximoBytes) errors.push("foto grande");
    else if (size > avisoBytes) console.warn("aviso: foto algo grande");
  }
}
if (errors.length) { console.error(errors.join("\\n")); process.exit(1); }
`);
  return dir;
}

test("reglasDelComprobador: confirma lo que frena, descarta lo que no y deja la web como estaba", () => {
  const dir = webDePrueba();
  const antes = readFileSync(join(dir, "content/projects/a.json"), "utf-8");
  const campos = leerPanel(dir, ".pages.yml").campos;
  const r = reglasDelComprobador(dir, "npm run check && echo generar", campos);
  const reglas = r.reglas.map((x) => `${x.campo}|${x.clave}|${x.valor}`).sort();
  assert.deepEqual(reglas, [
    "a.photos[0].image|maxsize|2MB",
    "a.photos|list.max|3",
    "a.slug|pattern|^[a-z0-9-]+$",
    "a.slug|required|true",
  ]);
  assert.ok(r.reglas.every((x) => x.origen === "comprobador de la web" && /check\.mjs, línea \d+/.test(x.porque)));
  // «title» ya es obligatorio en el panel: no se repite
  // el aviso de 1 MB no frena la publicación: se descarta
  assert.deepEqual(r.descartadas.map((p) => `${p.clave}|${p.valor}`), ["maxsize|1MB"]);
  // «order» no se puede repetir entre entradas: el panel no puede impedirlo
  assert.deepEqual(r.notas.map((n) => n.campo), ["a.order"]);
  assert.equal(readFileSync(join(dir, "content/projects/a.json"), "utf-8"), antes);
  assert.equal(statSync(join(dir, "img/a.jpg")).size, 100);
});
