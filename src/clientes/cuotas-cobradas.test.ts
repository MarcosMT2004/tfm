// Tercera revisión del código (23-12-2026): al subir o quitar la cuota de un cliente cambiaba también lo ya cobrado.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { cuentasDe, PUBLICADA, type Cliente } from "./clientes.js";

process.env.CLIENTES = join(mkdtempSync(join(tmpdir(), "cuotas-")), "clientes.json");
const { cambiarCliente, hoyAqui, leerClientes } = await import("../app/paginas/clientes.js");
const hoy = hoyAqui(), enero = `${hoy.slice(0, 4)}-01`;
const poner = (cuota: Cliente["cuota"]) => writeFileSync(process.env.CLIENTES!, JSON.stringify([{ id: "bar", nombre: "Bar", fase: PUBLICADA, creado: hoy, pagos: [], cuota }]));
const cobrado = () => cuentasDe(leerClientes(), hoy).cobrado;

test("cambiar o quitar la cuota no cambia lo que ya se cobró", () => {
  poner({ centimos: 3000, desde: enero, pagadas: [enero] }); // apuntado con la app de antes
  assert.equal(cobrado(), 3000);
  cambiarCliente("bar", "fijo", { cuota: "35", desde: enero });
  assert.equal(cobrado(), 3000, "lo de enero se cobró a 30");
  cambiarCliente("bar", "fijo", { cuota: "" });
  assert.equal(leerClientes()[0].cuota, undefined);
  assert.equal(cobrado(), 3000);
});

test("cada mes se apunta con lo que costaba al pagarlo, y deshacer lo quita", () => {
  poner({ centimos: 3000, desde: hoy.slice(0, 7), pagadas: [] });
  cambiarCliente("bar", "cuotas", {});
  assert.equal(cobrado(), 3000);
  cambiarCliente("bar", "fijo", { cuota: "40", desde: hoy.slice(0, 7) });
  assert.equal(cobrado(), 3000);
  cambiarCliente("bar", "cuotas-no", {});
  assert.equal(cobrado(), 0);
});
