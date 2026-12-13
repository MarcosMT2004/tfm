// Banco fijo de los 17 cambios reales que rompieron webs ajenas (ampliación 1, parte 2; Evidencias 23).
// En el estudio, el Guardián los frenó todos (17/17) y los explicó en palabras normales (17/17). Esta
// prueba lo mantiene: si un cambio en el código del Guardián estropea uno, `npm test` lo dice.
//
// Sin datos de terceros: cada caso se rehace con DATOS INVENTADOS en una web mínima que tiene la misma
// forma que la real (el mismo tipo de panel, de campo y de cambio). En vez de instalar Astro, Jekyll o
// Next, la web se genera con un «doble» (casos-reales/dobles/*.mjs): un script pequeño que falla igual que
// el generador real y escribe el mismo texto de error que se leyó en el registro de GitHub. Lo que se
// prueba es el Guardián de verdad (main.ts entero: diferencias, comprobaciones, generar, detector y aviso).
//
// Cada caso se monta en una carpeta temporal propia y se pasa el Guardián con esa carpeta como directorio
// de trabajo (así no comparten resultados/tmp/guardian y pueden ir a la vez). Unos 3 s por caso.
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const AQUI = dirname(new URL(import.meta.url).pathname);
const MAIN = join(AQUI, "main.ts");
const DOBLES = join(AQUI, "casos-reales", "dobles");
const TSX = pathToFileURL(createRequire(import.meta.url).resolve("tsx/esm")).href;

type Archivos = Record<string, string>;
interface Caso {
  real: string; // qué pasó en la web real, en palabras (sin nombres)
  causa: string; // grupo de Evidencias 23
  doble: string; // archivo de dobles/ que hace de generador
  config: Archivos; // configuración del doble (esquema.json…)
  panel: string; // .pages.yml
  antes: Archivos; // la web publicada
  cambio: Archivos; // lo que guarda el cliente desde el panel (archivo → contenido nuevo)
  borrar?: string[]; // lo que borra el cliente desde el panel
  que: RegExp; // lo que tiene que decir el aviso grave
  donde?: RegExp; // dónde lo tiene que situar
}

const md = (datos: Record<string, string>, texto = "Texto de prueba.") => `---\n${Object.entries(datos).map(([k, v]) => `${k}: ${v}`).join("\n")}\n---\n${texto}\n`;
const json = (d: unknown) => JSON.stringify(d, null, 2) + "\n";

// --- Paneles (como los de las webs reales, con nombres inventados) ---
const PANEL_NOTAS = `content:
  - name: notas
    label: Notas
    type: collection
    path: src/content/notas
    format: yaml-frontmatter
    fields:
      - { name: title, label: Título, type: string, required: true }
      - { name: summary, label: Resumen, type: string }
      - { name: body, label: Texto, type: rich-text }
`;
const ESQUEMA_NOTAS = { "esquema.json": json({ notas: { carpeta: "src/content/notas", obligatorios: ["title", "summary"] } }) };
const NOTAS = { "src/content/notas/rios.md": md({ title: "Peces de río", summary: "Los más comunes" }), "src/content/notas/lagos.md": md({ title: "Peces de lago", summary: "Los de agua quieta" }) };

const PANEL_BLOG = `content:
  - name: blog
    label: Entradas del blog
    type: collection
    path: src/content/blog
    format: yaml-frontmatter
    fields:
      - { name: title, label: Título, type: string, required: true }
      - { name: description, label: Descripción, type: string }
      - { name: image, label: Foto, type: image }
      - { name: body, label: Texto, type: rich-text }
`;
const ESQUEMA_BLOG = { "esquema.json": json({ blog: { carpeta: "src/content/blog", obligatorios: ["title", "description"] } }) };
const BLOG = { "src/content/blog/primer-viaje.md": md({ title: "Primer viaje", description: "Salimos de casa" }), "src/content/blog/segundo-viaje.md": md({ title: "Segundo viaje", description: "Hacia el norte" }) };

const PANEL_ORGS = `content:
  - name: organizaciones
    label: Organizaciones
    type: collection
    path: src/content/organizaciones
    format: json
    fields:
      - { name: name, label: Nombre, type: string, required: true }
      - { name: slug, label: Dirección corta, type: string, required: false }
      - { name: role, label: Puesto, type: string }
`;

const PANEL_PECES = `content:
  - name: peces
    label: Peces
    type: collection
    path: src/content/peces
    format: yaml-frontmatter
    fields:
      - { name: title, label: Nombre común, type: string, required: true }
      - { name: origin, label: Origen, type: string }
      - { name: juvenile, label: Aspecto de joven, type: string }
      - { name: draft, label: Borrador, type: boolean }
`;

const PANEL_RECETAS = `content:
  - name: ingredientes
    label: Ingredientes
    type: collection
    path: _ingredientes
    format: yaml-frontmatter
    fields:
      - { name: title, label: Título, type: string }
      - { name: body, label: Texto, type: rich-text }
`;
const RECETAS = {
  "jekyll.json": json({ carpeta: "_ingredientes" }),
};
const MASA = "Harina, mantequilla y agua.";
const receta = (titulo: string, include: string) => md({ title: titulo }, `Para la base:\n\n{%- include_relative ${include} %}\n\nY luego al horno.`);

const PANEL_CONTACTOS = `content:
  - name: contactos
    label: Contactos
    type: file
    path: src/data/contactos.json
    format: json
    fields:
      - name: contactos
        label: Personas de contacto
        type: object
        list: true
        fields:
          - { name: nombre, label: Nombre, type: string }
          - { name: cargo, label: Cargo, type: string }
          - { name: telefono, label: Teléfono, type: string }
`;
const CONTACTOS = [{ nombre: "Lucía Gómez", cargo: "Entrenadora", telefono: "600 000 001" }, { nombre: "Pablo Ruiz", cargo: "Secretario", telefono: "600 000 002" }];

const PANEL_LIBROS = `content:
  - name: contactos
    label: Libros
    type: file
    path: src/data/contactos.json
    format: json
    fields:
      - name: contactos
        label: Libros
        type: object
        list: true
        fields:
          - { name: nombre, label: Título, type: string }
          - { name: cargo, label: Descripción, type: text }
          - { name: telefono, label: Enlace de compra, type: string }
`;

const PANEL_AUTORES = `content:
  - name: blog
    label: Blog
    type: collection
    path: src/content/blog
    format: yaml-frontmatter
    fields:
      - { name: title, label: Título, type: string }
      - { name: author, label: Autor, type: string }
      - { name: body, label: Texto, type: rich-text }
  - name: autores
    label: Autores
    type: collection
    path: src/content/autores
    format: json
    fields:
      - { name: name, label: Nombre, type: string }
`;

const PANEL_PELUCAS = `content:
  - name: pelucas
    label: Catálogo
    type: collection
    path: content/pelucas
    format: json
    fields:
      - { name: name, label: Nombre, type: string }
      - { name: photo, label: Foto, type: image }
      - { name: price, label: Precio, type: number }
`;

const PANEL_ARTICULOS = `content:
  - name: articulos
    label: Artículos
    type: collection
    path: content/articulos
    format: json
    fields:
      - { name: title, label: Título, type: string }
      - name: references
        label: Referencias
        type: object
        list: true
        fields:
          - { name: title, label: Título, type: string }
          - { name: url, label: Dirección, type: string }
`;

const PANEL_NOTICIAS = `media:
  input: src/assets/images
  output: ../../assets/images
content:
  - name: noticias
    label: Noticias
    type: collection
    path: src/content/noticias
    format: yaml-frontmatter
    fields:
      - { name: title, label: Título, type: string }
      - { name: image, label: Foto, type: image }
      - { name: body, label: Texto, type: rich-text }
`;
// una foto de verdad (1×1 px) para las webs que la necesitan
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64").toString("latin1");

const CASOS: Caso[] = [
  // --- Campo obligatorio para la web pero opcional en el panel (8 casos reales) ---
  ...["la familia de las carpas", "nombres científicos (2ª parte)"].map((titulo, i): Caso => ({
    real: `nota nueva sin resumen (Astro, caso ${i + 1} de 2 en la misma web)`,
    causa: "obligatorio en la web, opcional en el panel",
    doble: "astro-esquema.mjs", config: ESQUEMA_NOTAS, panel: PANEL_NOTAS, antes: NOTAS,
    cambio: { [`src/content/notas/nota-${i + 1}.md`]: md({ title: titulo }) },
    que: /es obligatorio y está vacío/, donde: new RegExp(`Notas «nota-${i + 1}» › Resumen`),
  })),
  ...["Prueba", "Prueba otra vez"].map((titulo, i): Caso => ({
    real: `entrada de blog nueva sin descripción (Astro, ${i ? "repetida al rato" : "primer intento"})`,
    causa: "obligatorio en la web, opcional en el panel",
    doble: "astro-esquema.mjs", config: ESQUEMA_BLOG, panel: PANEL_BLOG, antes: BLOG,
    cambio: { "src/content/blog/prueba.md": md({ title: titulo }) },
    que: /es obligatorio y está vacío/, donde: /Entradas del blog «prueba» › Descripción/,
  })),
  {
    real: "organización nueva sin «slug», que el panel tenía con required: false (Astro, JSON)",
    causa: "obligatorio en la web, opcional en el panel",
    doble: "astro-esquema.mjs", config: { "esquema.json": json({ organizaciones: { carpeta: "src/content/organizaciones", obligatorios: ["name", "slug"] } }) },
    panel: PANEL_ORGS, antes: { "src/content/organizaciones/club-de-remo.json": json({ name: "Club de remo", slug: "club-de-remo", role: "Voluntario" }) },
    cambio: { "src/content/organizaciones/banco-de-alimentos.json": json({ name: "Banco de alimentos", role: "Coordinador" }) },
    que: /es obligatorio y está vacío/, donde: /Organizaciones «banco-de-alimentos» › Dirección corta/,
  },
  {
    real: "borra la descripción de una entrada que ya estaba publicada (Astro)",
    causa: "obligatorio en la web, opcional en el panel",
    doble: "astro-esquema.mjs", config: ESQUEMA_BLOG, panel: PANEL_BLOG, antes: BLOG,
    cambio: { "src/content/blog/segundo-viaje.md": md({ title: "Segundo viaje" }) },
    que: /es obligatorio y está vacío/, donde: /Entradas del blog «segundo-viaje» › Descripción/,
  },
  {
    real: "pez nuevo sin origen: la web acepta dos formas de ficha y no cumple ninguna (Astro, «Did not match union»)",
    causa: "obligatorio en la web, opcional en el panel",
    doble: "astro-esquema.mjs", config: { "esquema.json": json({ peces: { carpeta: "src/content/peces", obligatorios: ["title"], formas: [["origin", "juvenile"], ["origin"]] } }) },
    panel: PANEL_PECES, antes: { "src/content/peces/trucha.md": md({ title: "Trucha", origin: "Ríos del norte" }) },
    cambio: { "src/content/peces/espadin-verde.md": md({ title: "Espadín verde", draft: "false" }) },
    que: /falta «Origen»/, donde: /^Peces «espadin-verde»$/,
  },
  // --- El editor estropea código de la web dentro del texto (3 casos reales, misma web) ---
  ...["Pastel de verduras", "Empanada sin carne", "Pastel de setas"].map((titulo, i): Caso => ({
    real: `el editor convierte «masa.md» en un enlace dentro de {%- include_relative %} (Jekyll, receta ${i + 1} de 3)`,
    causa: "el editor estropea código de la web",
    doble: "jekyll-include.mjs", config: RECETAS, panel: PANEL_RECETAS,
    antes: { "_ingredientes/masa.md": MASA, [`_ingredientes/receta-${i + 1}.md`]: receta(titulo, "masa.md"), "_ingredientes/otra.md": receta("Otra receta", "masa.md") },
    cambio: { [`_ingredientes/receta-${i + 1}.md`]: receta(`${titulo} (mejorado)`, "[masa.md](http://masa.md)") },
    que: /trozo de código de la web.*\[masa\.md\]\(http:\/\/masa\.md\)/,
  })),
  // --- Foto borrada o mal enlazada (2 casos reales) ---
  {
    real: "borra desde el panel una foto que una noticia sigue usando (Astro, imágenes optimizadas)",
    causa: "foto borrada o mal enlazada",
    doble: "astro-imagen.mjs", config: { "imagenes.json": json({ carpeta: "src/content/noticias", campo: "image" }) },
    panel: PANEL_NOTICIAS,
    antes: { "src/assets/images/premio.png": PNG, "src/assets/images/otra.png": PNG, "src/content/noticias/premio.md": md({ title: "Premio al grupo", image: "../../assets/images/premio.png" }), "src/content/noticias/charla.md": md({ title: "Charla", image: "../../assets/images/otra.png" }) },
    cambio: {}, borrar: ["src/assets/images/premio.png"],
    que: /foto «premio\.png»/,
  },
  {
    real: "entrada nueva con la foto escrita a mano con otra mayúscula («Faro.PNG» y el archivo es faro.png)",
    causa: "foto borrada o mal enlazada",
    doble: "astro-imagen.mjs", config: { "imagenes.json": json({ carpeta: "src/content/blog", campo: "image" }) },
    panel: PANEL_BLOG, antes: { ...BLOG, "src/content/blog/faro.png": PNG },
    cambio: { "src/content/blog/el-faro.md": md({ title: "El faro", description: "Visita", image: "./Faro.PNG" }) },
    que: /«Faro\.PNG»/,
  },
  // --- Falta un dato que la página da por hecho (2 casos reales) ---
  {
    real: "contacto nuevo sin teléfono: la página hace .replace() sobre él (Astro)",
    causa: "falta un dato que la página da por hecho",
    doble: "contactos.mjs", config: {}, panel: PANEL_CONTACTOS, antes: { "src/data/contactos.json": json({ contactos: CONTACTOS }) },
    cambio: { "src/data/contactos.json": json({ contactos: [...CONTACTOS, { nombre: "Marta Sanz", cargo: "Monitora de los sábados por la mañana" }] }) },
    que: /falta un dato que la página necesita/,
  },
  {
    real: "libro nuevo sin enlace: la página hace .replace() sobre él (Next)",
    causa: "falta un dato que la página da por hecho",
    doble: "contactos.mjs", config: {}, panel: PANEL_LIBROS, antes: { "src/data/contactos.json": json({ contactos: CONTACTOS }) },
    cambio: { "src/data/contactos.json": json({ contactos: [...CONTACTOS, { nombre: "Oro del valle", cargo: "Novela" }] }) },
    que: /falta un dato que la página necesita/,
  },
  // --- Revisión propia de la web (2 casos reales) ---
  {
    real: "peluca nueva sin foto: la web tiene su propio script de revisión (Node)",
    causa: "revisión propia de la web",
    doble: "revision-propia.mjs", config: { "revision.json": json({ carpeta: "content/pelucas", obligatorios: { photo: "missing photo" } }) },
    panel: PANEL_PELUCAS, antes: { "content/pelucas/lisa.json": json({ name: "Lisa", photo: "/fotos/lisa.jpg", price: 90 }) },
    cambio: { "content/pelucas/rizada.json": json({ name: "Rizada", price: 120 }) },
    que: /la web revisa sus datos y dice: «rizada\.json: missing photo»/,
  },
  {
    real: "referencia nueva sin dirección válida: la web la revisa en Python (ValueError)",
    causa: "revisión propia de la web",
    doble: "revision-propia.mjs", config: { "revision.json": json({ carpeta: "content/articulos", referencias: "references", prefijo: "ValueError: " }) },
    panel: PANEL_ARTICULOS, antes: { "content/articulos/primer-articulo.json": json({ title: "Primer artículo", references: [{ title: "Manual", url: "https://example.org/manual" }] }) },
    cambio: { "content/articulos/primer-articulo.json": json({ title: "Primer artículo", references: [{ title: "Manual", url: "https://example.org/manual" }, { title: "Efectos de los anestésicos", url: "" }] }) },
    que: /la web revisa sus datos y dice: «primer-articulo\.json: Every reference needs a title and a valid URL»/,
  },
  // --- Nombre que tiene que coincidir con otra entrada (1 caso real) ---
  {
    real: "entrada nueva con el autor escrito a mano («ana perez»; en la web es «ana-perez»)",
    causa: "nombre que tiene que coincidir con otra entrada",
    doble: "autores.mjs", config: {}, panel: PANEL_AUTORES,
    antes: { "src/content/autores/ana-perez.json": json({ name: "Ana Pérez" }), "src/content/blog/hola.md": md({ title: "Hola", author: "ana-perez" }), "src/content/blog/version-2.md": md({ title: "Versión 2", author: "ana-perez" }) },
    cambio: { "src/content/blog/version-3.md": md({ title: "Versión 3", author: "ana perez" }) },
    que: /«ana perez» no existe en la web/,
  },
];

/** Monta la web publicada y la versión con el cambio del cliente en una carpeta temporal. */
function montar(c: Caso): string {
  const dir = mkdtempSync(join(tmpdir(), "guardian-real-"));
  const escribir = (base: string, archivos: Archivos) => {
    for (const [ruta, texto] of Object.entries(archivos)) {
      mkdirSync(dirname(join(base, ruta)), { recursive: true });
      writeFileSync(join(base, ruta), texto, ruta.endsWith(".png") ? "latin1" : "utf-8");
    }
  };
  const antes = join(dir, "antes");
  escribir(antes, { ...c.antes, ...c.config, ".pages.yml": c.panel });
  cpSync(DOBLES, join(antes, "dobles"), { recursive: true });
  cpSync(antes, join(dir, "despues"), { recursive: true });
  escribir(join(dir, "despues"), c.cambio);
  for (const b of c.borrar ?? []) rmSync(join(dir, "despues", b));
  writeFileSync(join(dir, "web.json"), JSON.stringify({ nombre: "Web de prueba", construir: `node dobles/${c.doble}`, panel: ".pages.yml", salida: "dist", paginas: ["index.html"], limiteArchivoMB: 100 }));
  return dir;
}

/** Pasa el Guardián de verdad (main.ts) con la carpeta del caso como directorio de trabajo. */
function guardian(dir: string): Promise<{ codigo: number | null; resultado: any; salida: string }> {
  return new Promise((ok) => {
    const p = spawn(process.execPath, ["--import", TSX, MAIN, "--web", "web.json", "--antes", "antes", "--despues", "despues", "--json", "resultado.json"], { cwd: dir });
    let salida = "";
    p.stdout.on("data", (d) => (salida += d));
    p.stderr.on("data", (d) => (salida += d));
    p.on("close", (codigo) => {
      let resultado: any = null;
      try {
        resultado = JSON.parse(readFileSync(join(dir, "resultado.json"), "utf-8"));
      } catch {}
      ok({ codigo, resultado, salida });
    });
  });
}

test("casos reales: son 17, como en el estudio (Evidencias 23)", () => {
  assert.equal(CASOS.length, 17);
});

// a la vez, de 6 en 6 (cada caso tiene su carpeta): unos 15 s en vez de casi un minuto
describe("casos reales del estudio", { concurrency: 6 }, () => {
for (const c of CASOS) {
  test(`casos reales (${c.causa}): ${c.real}`, { timeout: 120_000 }, async () => {
    const dir = montar(c);
    try {
      const { codigo, resultado, salida } = await guardian(dir);
      assert.ok(resultado, `el Guardián no dejó resultado.json:\n${salida.slice(-2000)}`);
      assert.equal(resultado.veredicto, "frenado", salida.slice(-2000));
      assert.equal(codigo, 1);
      const graves = resultado.avisos.filter((a: any) => a.grave);
      const texto = graves.map((a: any) => `${a.donde}: ${a.que}`).join("\n");
      assert.ok(graves.some((a: any) => c.que.test(a.que)), `ningún aviso grave dice ${c.que}:\n${texto}`);
      if (c.donde) assert.ok(graves.some((a: any) => c.que.test(a.que) && c.donde!.test(a.donde)), `no lo sitúa en ${c.donde}:\n${texto}`);
      // nada de avisos genéricos: el cliente tiene que saber qué pasa
      assert.ok(!graves.some((a: any) => /no se puede generar|no los acepta/.test(a.que)), texto);
      // si la web no se ha podido generar, no hay páginas que comparar: no se avisa de «páginas que ya no existen»
      assert.ok(!resultado.avisos.some((a: any) => /ya no existe/.test(a.que)), resultado.avisos.map((a: any) => `${a.donde}: ${a.que}`).join("\n"));
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
}
});
