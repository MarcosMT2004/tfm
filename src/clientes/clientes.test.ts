// «Clientes y cobros» (ronda 14, función 2).
import { test } from "node:test";
import assert from "node:assert/strict";
import { cuentasDe, cuotasPendientes, EN_MARCHA, loQueToca, MAQUETA, nuevoCliente, pasarA, PERDIDO, proximaRenovacion, PUBLICADA, yaSeCobra } from "./clientes.js";

const HOY = "2026-12-22";
const bar = () => nuevoCliente("Bar Olmo", [], HOY);

test("al enseñar la maqueta se apunta solo cuándo volver a preguntar, y no molesta hasta ese día", () => {
  const c = pasarA(bar(), MAQUETA, HOY);
  assert.equal(c.siguiente?.fecha, "2026-12-25");
  assert.deepEqual(loQueToca([c], HOY), []);
  assert.match(loQueToca([c], "2026-12-26")[0].que, /maqueta/);
});

test("al aceptar salen los dos pagos: el primero toca ya; el segundo, al publicarla", () => {
  let c = pasarA(bar(), EN_MARCHA, HOY, { centimos: 45001, aCuenta: 50 });
  assert.deepEqual(c.pagos.map((p) => p.centimos), [22501, 22500]);
  assert.equal(cuentasDe([c], HOY).deben, 22501);
  c = pasarA({ ...c, pagos: c.pagos.map((p, i) => (i ? p : { ...p, pagado: HOY })) }, PUBLICADA, "2027-01-20");
  assert.equal(cuentasDe([c], "2027-01-20").deben, 22500);
  assert.equal(cuentasDe([c], HOY).cobrado, 22501);
  // volver a pasar por «En marcha» no duplica los pagos
  assert.equal(pasarA(c, EN_MARCHA, HOY, { centimos: 90000, aCuenta: 50 }).pagos.length, 2);
});

test("cuotas: cuenta los meses que faltan, también al cambiar de año, y deja de contar si el cliente se va", () => {
  const c = { ...bar(), fase: PUBLICADA, cuota: { centimos: 3000, desde: "2026-11", pagadas: ["2026-12"] } };
  assert.deepEqual(cuotasPendientes(c, "2027-02-01"), ["2026-11", "2027-01", "2027-02"]);
  assert.match(loQueToca([c], "2027-02-01")[0].que, /Cobrar 90 €: 3 cuotas, desde noviembre de 2026/);
  assert.equal(cuentasDe([c], HOY).alMes, 3000);
  assert.deepEqual(loQueToca([{ ...c, fase: PERDIDO }], "2027-02-01"), []);
});

test("el dominio avisa 30 días antes, cada año", () => {
  const c = { ...bar(), renueva: "2025-01-10" };
  assert.equal(proximaRenovacion(c, HOY), "2027-01-10");
  assert.match(loQueToca([c], HOY)[0].que, /10 de enero/);
  assert.deepEqual(loQueToca([c], "2026-11-01"), []);
  assert.equal(proximaRenovacion({ ...c, renueva: "2024-02-29" }, HOY), "2027-02-28");
});

test("el segundo pago se pide antes de publicar: se marca que la web está lista y ya sale por cobrar", () => {
  const c = pasarA(bar(), EN_MARCHA, HOY, { centimos: 45001, aCuenta: 50 });
  assert.equal(cuentasDe([yaSeCobra(c, 1, "2027-01-15")], "2027-01-15").deben, 45001);
  assert.match(loQueToca([yaSeCobra(c, 1, "2027-01-15")], "2027-01-15").map((t) => t.que).join(), /al entregarla/);
  assert.equal(yaSeCobra(c, 0, "2027-01-15").pagos[0].vence, HOY, "el que ya tocaba no cambia de fecha");
});
