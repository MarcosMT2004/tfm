// Pruebas de la mejora 4 de la ronda 6 (2026-12-16): el informe del mes en PDF, con la marca de Marcos.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { htmlDelInforme, mesAnterior, pdfDelInforme } from "./informe-pdf.js";

test("mesAnterior: el día 1 se manda el informe del mes que acaba de terminar", () => {
  assert.equal(mesAnterior(new Date("2027-01-01T07:00:00Z")), "2026-12");
  assert.equal(mesAnterior(new Date("2027-03-15T07:00:00Z")), "2027-02");
});

test("htmlDelInforme: con tu nombre, tu color y tu logo; lo del cliente, escapado", () => {
  const dir = mkdtempSync(join(tmpdir(), "marca-"));
  writeFileSync(join(dir, "logo.png"), Buffer.from("89504e47", "hex"));
  const h = htmlDelInforme("# Tu web en diciembre de 2026\n\nPanadería <b>Ana</b>", { nombre: "Estudio Marcos", color: "#00463c", logo: "logo.png" }, dir);
  assert.match(h, /Estudio Marcos/);
  assert.match(h, /--marca: #00463c/);
  assert.match(h, /src="data:image\/png;base64,iVBORw==/);
  assert.match(h, /Panadería &lt;b&gt;Ana&lt;\/b&gt;/);
  assert.match(h, /<h1>Tu web en diciembre de 2026<\/h1><p>Panadería/); // título y web, en la banda de color
});

test("htmlDelInforme: el título no se repite debajo y las cifras van arriba", () => {
  const h = htmlDelInforme("# Tu web en diciembre\n\nBar\n\nHola.\n\n## Lo que se publicó\n\n- Una cosa\n", {}, tmpdir(), [{ n: 4, que: "cambios publicados" }]);
  assert.equal(h.match(/Tu web en diciembre/g)?.length, 2); // el título de la pestaña y el de la hoja
  assert.match(h, /<b>4<\/b>cambios publicados[^]*<main>[^]*Hola[^]*Lo que se publicó/);
});

test("htmlDelInforme: un color que no es un color o un logo que no está no rompen nada", () => {
  const h = htmlDelInforme("# Hola", { color: "red;}</style><script>", logo: "no-existe.png" }, tmpdir());
  assert.doesNotMatch(h, /<script>/);
  assert.doesNotMatch(h, /<img/);
});

test("pdfDelInforme: deja un PDF de verdad", { timeout: 60_000 }, async () => {
  const salida = join(mkdtempSync(join(tmpdir(), "pdf-")), "informe.pdf");
  await pdfDelInforme(htmlDelInforme("# Tu web en diciembre de 2026\n\n- 3 cambios", {}, tmpdir()), salida);
  assert.equal(readFileSync(salida).subarray(0, 5).toString(), "%PDF-");
});
