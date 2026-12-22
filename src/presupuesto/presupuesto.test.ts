// Pruebas de «Presupuesto» (ronda 11, función 2).
import { test } from "node:test";
import assert from "node:assert/strict";
import { cuentas, euros, htmlDelPresupuesto, horasDeEntrada, leerNumero } from "./presupuesto.js";

test("las cuentas salen en céntimos, sin decimales raros", () => {
  // 0,1 + 0,2 horas a 35 € son 10,50 € justos; con IVA del 21 %, 12,71 € (12,705 se redondea hacia arriba)
  const c = cuentas([{ que: "a", horas: 0.1 }, { que: "b", horas: 0.2 }], 35, 21);
  assert.deepEqual(c, { lineas: [350, 700], base: 1050, iva: 221, total: 1271, horas: 0.3 });
});

test("se entienden los números escritos en español", () => {
  assert.equal(leerNumero("1,5"), 1.5);
  assert.equal(leerNumero("1.250,50"), 1250.5);
  assert.equal(leerNumero("35.5"), 35.5);
  assert.equal(leerNumero("1.200"), 1200); // mil doscientos euros, no uno con veinte
  assert.equal(leerNumero("1.250.000 €"), 1250000);
  assert.equal(leerNumero("tres"), undefined);
  assert.equal(leerNumero("-2"), undefined);
  assert.equal(leerNumero(""), undefined);
  assert.equal(euros(127100), "1.271,00 €");
});

test("lo importante lleva más horas de entrada que un detalle", () => {
  assert.ok(horasDeEntrada("importante") > horasDeEntrada("medio"));
  assert.ok(horasDeEntrada("medio") > horasDeEntrada("detalle"));
});

test("la hoja lleva lo elegido, el total y la cuota solo si la hay", () => {
  const d = { host: "bar.example", nota: 64, cliente: "Bar <Pepe>", marca: "Marcos", color: "#00463c", fecha: "2026-12-22T10:00:00Z", dias: 30, precio: 30, iva: 21, partidas: [{ que: "la web no tiene candado", porque: "el navegador avisa", arreglo: "activar el certificado", horas: 2 }], cuota: 0 };
  const h = htmlDelPresupuesto(d);
  assert.ok(h.includes("Bar &lt;Pepe&gt;") && h.includes("72,60 €") && h.includes("La web no tiene candado"));
  assert.ok(!h.includes("Cada mes"));
  assert.ok(htmlDelPresupuesto({ ...d, cuota: 25 }).includes("Cada mes"));
  assert.ok(h.includes("21 de enero de 2027"), "vale 30 días");
});
