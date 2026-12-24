// Presupuesto de una web nueva (ronda 13, función 2).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pdfDelInforme } from "../app/informe-pdf.js";
import { DE_SERIE, guardarPrecios, htmlDeWebNueva, leerTarifas, plazos } from "./nueva.js";

test("plazos: los dos pagos suman siempre el total, aunque sea impar", () => {
  assert.deepEqual(plazos(66551, 50), [33276, 33275]);
  assert.deepEqual(plazos(1000, 0), [0, 1000]);
});

test("la hoja lleva lo que incluye, los extras elegidos y el total con IVA", () => {
  const d = { cliente: "Bar <Pepe>", marca: "Marcos", color: "#00463c", fecha: "2026-12-22T10:00:00Z", dias: 30, iva: 21, aCuenta: 50, rondas: 2, cuota: 0, tipo: { nombre: "Restaurante", incluye: ["Carta con sus precios"], precio: 500 }, extras: [{ nombre: "Logo", precio: 50 }] };
  const h = htmlDeWebNueva(d);
  for (const x of ["Bar &lt;Pepe&gt;", "Carta con sus precios", "Logo", "665,50 €", "332,75 €", "2 rondas de cambios"]) assert.ok(h.includes(x), x);
  assert.ok(!h.includes("Cada mes"));
  assert.ok(htmlDeWebNueva({ ...d, cuota: 30 }).includes("Cada mes"));
  assert.ok(!htmlDeWebNueva({ ...d, aCuenta: 0 }).includes("al empezar"));
});

test("los precios de Marcos se guardan en su ordenador y no están en el código", () => {
  assert.ok([...DE_SERIE.tipos, ...DE_SERIE.extras].every((x) => x.precio === 0));
  const f = join(mkdtempSync(join(tmpdir(), "tar-")), "tarifas.json");
  guardarPrecios({ t0: "250", x1: "90", cuota: "25", aCuenta: "50", rondas: "2" }, f);
  const t = leerTarifas(f);
  assert.deepEqual([t.tipos[0].precio, t.tipos[1].precio, t.extras[1].precio, t.cuota], [250, 0, 90, 25]);
});

test("el presupuesto con cuota cabe en una hoja: la firma no se queda sola en la segunda", async () => {
  const f = join(mkdtempSync(join(tmpdir(), "pre-")), "p.pdf");
  await pdfDelInforme(htmlDeWebNueva({ cliente: "Casa Retama", marca: "Ponte web", color: "#00463c", fecha: "2026-12-22T10:00:00Z", dias: 15, iva: 21, aCuenta: 50, rondas: 2, cuota: 30, tipo: { ...DE_SERIE.tipos[2], precio: 690 }, extras: [{ nombre: "Logo sencillo", precio: 60 }] }), f, { top: "0", bottom: "0", left: "0", right: "0" });
  assert.equal(readFileSync(f, "latin1").match(/\/Type\s*\/Page\b/g)?.length, 1);
});
