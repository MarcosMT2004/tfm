// Pruebas de la mejora 2 (npm test): reglas del panel propuestas en segundos, leyendo la web (panel y
// contenido), sin generar nada. Marcos las acepta o rechaza una a una en la app.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { reglasRapidas } from "./reglas-rapidas.js";
import { aplicarReglas } from "./reglas.js";

function web(panel: string, archivos: Record<string, unknown>): string {
  const d = mkdtempSync(join(tmpdir(), "rapidas-"));
  writeFileSync(join(d, ".pages.yml"), panel);
  for (const [f, v] of Object.entries(archivos)) {
    mkdirSync(join(d, f, ".."), { recursive: true });
    writeFileSync(join(d, f), JSON.stringify(v));
  }
  return d;
}

const PANEL = `content:
  - name: inicio
    label: Portada
    type: file
    path: datos/inicio.json
    fields:
      - { name: titulo, label: Título, type: string }
      - { name: web, label: Web, type: string }
      - { name: correo, label: Correo, type: string }
      - { name: nota, label: Nota, type: string, required: true, options: { maxlength: 50 }, pattern: "^[^<>]*$" }
      - name: obras
        label: Obras
        type: object
        list: true
        fields:
          - { name: nombre, label: Nombre, type: string }
          - { name: pie, label: Pie de foto, type: string }
`;
const DATOS = {
  titulo: "Taller de cerámica",
  web: "https://ejemplo.org",
  correo: "hola@ejemplo.org",
  nota: "Abierto",
  obras: [
    { nombre: "Cuenco azul", pie: "" },
    { nombre: "Jarra de barro", pie: "Hecha a mano" },
    { nombre: "Plato llano grande", pie: "" },
  ],
};

const de = (reglas: ReturnType<typeof reglasRapidas>, campo: string, clave: string) => reglas.find((r) => r.campo === campo && r.clave === clave);

test("reglasRapidas: un texto siempre rellenado se propone obligatorio; uno que a veces está vacío, no", () => {
  const r = reglasRapidas(web(PANEL, { "datos/inicio.json": DATOS }), ".pages.yml");
  assert.ok(de(r, "inicio.obras[0].nombre", "required"));
  assert.equal(de(r, "inicio.obras[0].pie", "required"), undefined);
});

test("reglasRapidas: sin código (< >) en los textos que nunca lo llevan, y tope de letras con holgura", () => {
  const r = reglasRapidas(web(PANEL, { "datos/inicio.json": DATOS }), ".pages.yml");
  assert.equal(de(r, "inicio.titulo", "pattern")?.valor, "^[^<>]*$");
  const max = de(r, "inicio.obras[0].nombre", "maxlength")!;
  assert.ok(max.valor >= 18 * 1.5 && max.valor % 10 === 0, `el tope (${max.valor}) deja margen sobre el más largo (18) y es redondo`);
  assert.match(max.porque, /18/); // dice de dónde sale
  assert.equal(max.origen, "datos de la web");
});

test("reglasRapidas: los enlaces y correos se proponen con su formato", () => {
  const r = reglasRapidas(web(PANEL, { "datos/inicio.json": DATOS }), ".pages.yml");
  assert.match(String(de(r, "inicio.web", "pattern")?.valor), /https/);
  assert.match(String(de(r, "inicio.correo", "pattern")?.valor), /@/);
  assert.equal(de(r, "inicio.web", "pattern")?.valor === "^[^<>]*$", false); // el de enlace sustituye al de sin código
});

test("reglasRapidas: no propone lo que el panel ya tiene", () => {
  const r = reglasRapidas(web(PANEL, { "datos/inicio.json": DATOS }), ".pages.yml");
  assert.equal(de(r, "inicio.nota", "required"), undefined);
  assert.equal(de(r, "inicio.nota", "maxlength"), undefined);
  assert.equal(r.filter((x) => x.campo === "inicio.nota" && x.valor === "^[^<>]*$").length, 0); // «sin código» ya está
});

test("reglasRapidas: con pocos ejemplos no inventa topes de letras (podría ser casualidad)", () => {
  const r = reglasRapidas(web(PANEL, { "datos/inicio.json": DATOS }), ".pages.yml");
  assert.equal(de(r, "inicio.titulo", "maxlength"), undefined); // un solo título
});

test("reglasRapidas: una lista siempre con elementos no se puede dejar vacía, y lleva un máximo con margen", () => {
  const r = reglasRapidas(web(PANEL, { "datos/inicio.json": DATOS }), ".pages.yml");
  assert.equal(de(r, "inicio.obras", "list.min")?.valor, 1);
  assert.ok((de(r, "inicio.obras", "list.max")?.valor ?? 0) >= 6);
});

test("reglasRapidas: tope de palabras sin espacios (nunca menos de 20), con el mismo formato que mide el Cliente Torpe", async () => {
  const { limitesDeReglas } = await import("../guardian/codigo.js");
  const r = reglasRapidas(web(PANEL, { "datos/inicio.json": DATOS }), ".pages.yml");
  const palabra = r.find((x) => x.campo === "inicio.obras[0].nombre" && x.clave === "pattern" && /S\{/.test(x.valor))!;
  assert.ok(palabra, "falta la regla de palabras seguidas");
  // el Guardián al revés la sabe volver a medir: 20 letras seguidas como mucho
  assert.deepEqual(limitesDeReglas([palabra]).map((l) => [l.tipo, l.valor]), [["palabra", 20]]);
  assert.ok(new RegExp(palabra.valor).test("Plato llano grande"));
  assert.ok(!new RegExp(palabra.valor).test("Platollanograndeyhondoazul"));
});

test("juntarReglas: las del Cliente Torpe mandan; de las rápidas solo entra lo que no repite campo y tipo", async () => {
  const { juntarReglas } = await import("./reglas-rapidas.js");
  const base = { defRuta: { entrada: 0, nombres: ["t"] }, porque: "", origen: "prueba" as const };
  const medidas = [{ ...base, campo: "a.t", clave: "pattern" as const, valor: "^(?![\\s\\S]*\\S{25})[\\s\\S]*$" }];
  const rapidas = [
    { ...base, campo: "a.t", clave: "pattern" as const, valor: "^(?![\\s\\S]*\\S{21})[\\s\\S]*$" }, // misma clase: fuera
    { ...base, campo: "a.t", clave: "pattern" as const, valor: "^[^<>]*$" }, // sin código: entra
    { ...base, campo: "a.t", clave: "required" as const, valor: true },
  ];
  assert.deepEqual(juntarReglas(medidas, rapidas).map((r) => String(r.valor)), [medidas[0].valor, "^[^<>]*$", "true"]);
});

test("aplicarReglas: un panel con una clave repetida, que Pages CMS admite, también se puede mejorar (webs nuevas, 22-12)", () => {
  const panel = "content:\n  - name: a\n    type: file\n    path: a.json\n    fields:\n      - name: t\n        type: string\n        required: true\n        required: true\n";
  const regla = { campo: "a.t", defRuta: { entrada: 0, nombres: ["t"] }, clave: "maxlength", valor: 40, porque: "", origen: "prueba" } as any;
  assert.match(aplicarReglas(panel, [regla]), /maxlength: 40/);
});
