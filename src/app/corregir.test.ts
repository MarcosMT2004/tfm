// 24-12: corregir en la app un cambio que ha frenado el Guardián.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { aplicarCorrecciones, camposPorCorregir, leerValor, textoDeValor } from "./corregir.js";

const PANEL = `content:
  - name: tarifas
    label: Tarifas
    type: file
    path: datos/tarifas.json
    fields:
      - { name: titulo, label: Título, type: string, options: { maxlength: 20 } }
      - { name: precio, label: Precio, type: number }
      - { name: abierto, label: Abierto, type: boolean }
      - { name: foto, label: Foto, type: image }
      - { name: visitas, label: Visitas, type: object, list: true, fields: [{ name: nombre, label: Nombre, type: string }] }
`;
function web(datos: object): string {
  const c = mkdtempSync(join(tmpdir(), "corregir-"));
  mkdirSync(join(c, "datos"));
  writeFileSync(join(c, ".pages.yml"), PANEL);
  writeFileSync(join(c, "datos/tarifas.json"), JSON.stringify(datos, null, 2));
  return c;
}
const bien = { titulo: "Tarifas", precio: 5, abierto: true, foto: "/a.jpg", visitas: [{ nombre: "Guiada" }] };
const mal = { titulo: "Superextraordinariamentelargo", precio: 5.5, abierto: true, foto: "/no-esta.jpg", visitas: [{ nombre: "Guiada" }] };
const avisos = [{ grave: true, donde: "Tarifas › Título", que: "la palabra es muy larga", hacer: "acórtala" }];

test("camposPorCorregir: primero lo que ha frenado el Guardián, con su motivo; después, lo demás que cambió", () => {
  const { frenados, otros } = camposPorCorregir(web(bien), web(mal), avisos);
  assert.deepEqual(frenados.map((c) => [c.etiqueta, c.valor, c.publicado, c.aviso?.hacer]), [["Tarifas › Título", mal.titulo, "Tarifas", "acórtala"]]);
  assert.deepEqual(otros.map((c) => [c.etiqueta, c.valor, c.publicado]), [["Tarifas › Precio", "5,5", "5"], ["Tarifas › Foto", "/no-esta.jpg", "/a.jpg"]]);
});

test("camposPorCorregir: un aviso de algo ya publicado también se puede corregir (no hay nada distinto que comparar)", () => {
  const { frenados } = camposPorCorregir(web(mal), web(mal), avisos);
  assert.deepEqual(frenados.map((c) => [c.etiqueta, c.valor, c.publicado]), [["Tarifas › Título", mal.titulo, undefined]]);
});

test("leerValor: guarda cada campo como lo haría el panel, y dice por qué no cabe", () => {
  assert.deepEqual(leerValor("5,5", { type: "number" } as any), { valor: 5.5 });
  assert.deepEqual(leerValor("Ruta a pie\n", { type: "string" } as any), { valor: "Ruta a pie" }, "un Intro sin querer no se guarda");
  assert.match(leerValor("cinco", { type: "number" } as any).error!, /número/);
  assert.deepEqual(leerValor("no", { type: "boolean" } as any), { valor: false });
  assert.match(leerValor("x".repeat(30), { type: "string", options: { maxlength: 20 } } as any).error!, /caben 20/);
  assert.match(leerValor(" ", { type: "string", required: true } as any).error!, /vacío/);
  assert.equal(textoDeValor(true), "sí");
});

test("aplicarCorrecciones: cambia solo lo que se ha tocado", () => {
  const nueva = web(mal);
  const { otros, frenados } = camposPorCorregir(web(bien), nueva, avisos);
  const campos = [...frenados, ...otros];
  const v: Record<string, string> = {};
  for (const c of campos) { v[`era|${c.clave}`] = c.valor; v[`v|${c.clave}`] = c.valor; }
  v[`v|${frenados[0].clave}`] = "Tarifas 2027";
  const r = aplicarCorrecciones(nueva, campos, v);
  assert.deepEqual(r.cambiados.map((c) => c.etiqueta), ["Tarifas › Título"]);
  assert.deepEqual(JSON.parse(readFileSync(join(nueva, "datos/tarifas.json"), "utf-8")), { ...mal, titulo: "Tarifas 2027" });
  assert.deepEqual([...r.archivos.keys()], ["datos/tarifas.json"]);
});

test("aplicarCorrecciones: si el cliente ha guardado otra cosa mientras tanto, no se pisa; y lo que no cabe no se guarda", () => {
  const nueva = web(mal);
  const { frenados } = camposPorCorregir(web(bien), nueva, avisos);
  const k = frenados[0].clave;
  assert.throws(() => aplicarCorrecciones(nueva, frenados, { [`era|${k}`]: "lo de hace un rato", [`v|${k}`]: "Nuevo" }), /ha vuelto a guardar/);
  const r = aplicarCorrecciones(nueva, frenados, { [`era|${k}`]: mal.titulo, [`v|${k}`]: "x".repeat(21) });
  assert.match(r.errores[k], /caben 20/);
  assert.equal(r.archivos.size, 0);
});

test("leerValor: «1.200» no se guarda como 1,2 euros: se pregunta", () => {
  const n = (t: string) => leerValor(t, { type: "number" } as any);
  assert.match(n("1.200").error!, /1200 o 1,2/);
  assert.match(n("12.000.000").error!, /número/);
  assert.deepEqual(n("1200"), { valor: 1200 });
  assert.deepEqual(n("12.50"), { valor: 12.5 });
  assert.deepEqual(n("0.125"), { valor: 0.125 });
  assert.match(n("Infinity").error!, /número/);
});
