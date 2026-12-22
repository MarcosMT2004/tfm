// Pruebas de la «Máquina del tiempo» (ronda 9, función 1).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fotosQueFaltan, loQueHabia, meses, recuperar } from "./tiempo.js";

const PANEL = `media: img
content:
  - { name: inicio, label: Inicio, type: file, path: datos/inicio.json, format: json, fields: [ { name: lema, label: Lema, type: string }, { name: platos, label: Platos, type: object, list: true, fields: [ { name: nombre, label: Nombre, type: string }, { name: precio, label: Precio, type: number } ] }, { name: dias, label: Días, type: string, list: true } ] }
  - { name: obras, label: Obras, type: collection, path: obras, fields: [ { name: titulo, label: Título, type: string }, { name: foto, label: Foto, type: image } ] }
`;
function web(archivos: Record<string, unknown>): string {
  const c = mkdtempSync(join(tmpdir(), "tiempo-"));
  for (const [f, v] of Object.entries({ ".pages.yml": PANEL, ...archivos })) {
    mkdirSync(dirname(join(c, f)), { recursive: true });
    writeFileSync(join(c, f), typeof v === "string" ? v : JSON.stringify(v));
  }
  return c;
}
const plato = (nombre: string, precio = 5) => ({ nombre, precio });

test("borrar el primero de una lista cuenta como una cosa borrada, no como que ha cambiado todo", () => {
  const antes = web({ "datos/inicio.json": { lema: "a", platos: [plato("Pisto"), plato("Migas"), plato("Gachas")], dias: ["L"] } });
  const ahora = web({ "datos/inicio.json": { lema: "a", platos: [plato("Migas"), plato("Gachas")], dias: ["L"] } });
  const r = loQueHabia(antes, ahora);
  assert.deepEqual(r.map((x) => [x.tipo, x.etiqueta]), [["borrado", "Inicio › Platos"]]);
  recuperar(ahora, antes, r);
  assert.deepEqual(JSON.parse(readFileSync(join(ahora, "datos/inicio.json"), "utf-8")).platos.map((p: any) => p.nombre), ["Pisto", "Migas", "Gachas"]);
});

test("un texto cambiado se recupera aunque su plato se haya movido, y lo nuevo se queda", () => {
  const antes = web({ "datos/inicio.json": { lema: "Pan de leña", platos: [plato("Pisto", 5), plato("Migas", 7)], dias: ["L", "M"] } });
  const ahora = web({ "datos/inicio.json": { lema: "Pan", platos: [plato("Nuevo"), plato("Migas", 70), plato("Pisto", 5)], dias: ["L"] } });
  const r = loQueHabia(antes, ahora);
  assert.deepEqual(r.map((x) => [x.tipo, x.etiqueta, x.antes, x.ahora]), [
    ["cambiado", "Inicio › Lema", "Pan de leña", "Pan"],
    ["cambiado", "Inicio › Platos «Migas» › Precio", "7", "70"],
    ["cambiado", "Inicio › Días", "L, M", "L"],
  ]);
  const tocados = recuperar(ahora, antes, [r[1]]);
  assert.deepEqual(tocados, ["datos/inicio.json"]);
  const d = JSON.parse(readFileSync(join(ahora, "datos/inicio.json"), "utf-8"));
  assert.deepEqual(d.platos, [plato("Nuevo"), plato("Migas", 7), plato("Pisto", 5)]);
  assert.equal(d.lema, "Pan"); // lo que no se ha marcado no se toca
});

test("una página borrada vuelve entera, con su foto si también se borró", () => {
  const antes = web({ "datos/inicio.json": {}, "obras/azul.md": "---\ntitulo: Azul\nfoto: /img/azul.jpg\n---\nTexto" });
  const ahora = web({ "datos/inicio.json": {} });
  const r = loQueHabia(antes, ahora);
  assert.deepEqual(r.map((x) => [x.tipo, x.etiqueta]), [["pagina", "Obras «azul»"]]);
  assert.deepEqual(recuperar(ahora, antes, r), ["obras/azul.md"]);
  assert.match(readFileSync(join(ahora, "obras/azul.md"), "utf-8"), /titulo: Azul[^]*Texto/);
  assert.deepEqual(fotosQueFaltan(r, ["img/azul.jpg", "img/otra.jpg"], ["img/otra.jpg"]), ["img/azul.jpg"]);
});

test("meses: cada día con la última versión de ese día, en hora de España", () => {
  const c = (sha: string, fecha: string) => ({ sha, fecha, titulo: "x" });
  const m = meses([c("d", "2026-12-21T23:30:00Z"), c("c", "2026-12-20T18:00:00Z"), c("b", "2026-12-20T09:00:00Z"), c("a", "2026-11-30T10:00:00Z")]);
  assert.deepEqual(m.map((x) => x.mes), ["2026-12", "2026-11"]);
  assert.deepEqual(m[0].dias.filter((d) => d.sha).map((d) => [d.dia, d.sha, d.cambios]), [[20, "c", 2], [22, "d", 1]]);
  assert.equal(m[0].dias.length, 31);
  assert.equal(m[0].hueco, 1); // diciembre de 2026 empieza en martes
});
