// Ronda 15: lo que se escribe una vez vale para todas las herramientas, y el presupuesto llega solo a «Clientes y cobros».
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const d = mkdtempSync(join(tmpdir(), "r15-"));
process.env.CLIENTES = join(d, "clientes.json");
process.env.FIRMA = join(d, "firma.json");
process.env.TARIFAS = join(d, "tarifas.json");
process.env.EXAMENES = d;

const valor = (pagina: string, nombre: string) => pagina.match(new RegExp(`name="${nombre}" value="([^"]*)"`))?.[1];

test("la firma y el color se escriben una vez y salen puestos en las demás", async () => {
  const { guardarFirma } = await import("./paginas/firma.js");
  const { paginaExaminar } = await import("./paginas/herramientas.js");
  const { paginaNueva } = await import("./paginas/nueva.js");
  guardarFirma({ marca: "Webs <Marcos>", color: "#112233" });
  for (const pagina of [paginaExaminar(), paginaNueva()]) assert.deepEqual([valor(pagina, "marca"), valor(pagina, "color")], ["Webs &lt;Marcos&gt;", "#112233"]);
  guardarFirma({ marca: "", contacto: "Escríbeme" }); // lo que una pantalla no pregunta se queda
  assert.deepEqual([valor(paginaExaminar(), "marca"), valor(paginaExaminar(), "color")], ["", "#112233"]);
  guardarFirma({ color: "javascript:1" });
  assert.equal(valor(paginaExaminar(), "color"), "#112233", "un color que no lo es no se guarda");
});

test("un presupuesto deja al cliente apuntado, con su precio puesto para cuando diga que sí", async () => {
  const { apuntarPresupuesto, leerClientes, paginaClientes, cambiarCliente } = await import("./paginas/clientes.js");
  const { paginaNueva, vistaNueva, presupuestoParaClientes } = await import("./paginas/nueva.js");
  const v = { cliente: "Bar Olmo", tipo: "2", t2: "1.000", e1: "si", x1: "100", extra: "Traducción", pextra: "50", iva: "21", aCuenta: "40", cuota: "30", dias: "30", apuntar: "si", marca: "Yo", color: "#112233" };
  assert.match(vistaNueva(v), /1\.391,50/);
  apuntarPresupuesto(v.cliente, presupuestoParaClientes(v));
  const [c] = leerClientes();
  assert.deepEqual([c.nombre, c.fase, c.presupuesto?.centimos, c.presupuesto?.aCuenta, c.presupuesto?.cuota], ["Bar Olmo", 2, 139150, 40, 3000]);
  assert.equal("marca" in c.presupuesto!.valores, false);
  // al volver a abrirlo sale igual que se dejó
  const otra = paginaNueva("bar olmo", "encargo");
  assert.match(otra, /name="tipo" value="2" checked/);
  assert.match(otra, /name="e1" value="si" checked/);
  assert.equal(valor(otra, "extra"), "Traducción");
  assert.match(paginaClientes(), /name="precio"[^>]*value="1\.391,50"/);
  // otra vez, con otro precio: es el mismo cliente, no uno más
  apuntarPresupuesto("BAR OLMO", { ...presupuestoParaClientes(v), centimos: 90000 });
  assert.equal(leerClientes().length, 1);
  cambiarCliente(c.id, "trato", { precio: "900", aCuenta: "40" });
  assert.deepEqual(leerClientes()[0].pagos.map((p) => p.centimos), [36000, 54000]);
  // al publicarla empieza la cuota que se presupuestó, el mes siguiente
  cambiarCliente(c.id, "fase", { fase: "4" });
  assert.equal(leerClientes()[0].cuota?.centimos, 3000);
  assert.ok(leerClientes()[0].cuota!.desde > new Date().toISOString().slice(0, 7));
  // un presupuesto nuevo a quien ya tiene la web no lo devuelve al principio
  apuntarPresupuesto("Bar Olmo", presupuestoParaClientes(v));
  assert.equal(leerClientes()[0].fase, 4);
  apuntarPresupuesto("  ", presupuestoParaClientes(v));
  assert.equal(leerClientes().length, 1);
});

test("los nombres de los clientes se ofrecen al escribir en cualquier herramienta", async () => {
  const { paginaResenas } = await import("./paginas/resenas.js");
  const pagina = paginaResenas();
  assert.match(pagina, /<datalist id="clientes">[^]*Bar Olmo/);
  assert.match(pagina, /name="cliente"[^>]*list="clientes"/);
});

test("un examen de antes sale con la nota de ahora, y se puede quitar de la lista", async () => {
  const { leerExamen, quitarExamen } = await import("./paginas/herramientas.js");
  const viejo = (host: string) => {
    mkdirSync(join(d, host));
    writeFileSync(join(d, host, "examen.json"), JSON.stringify({ url: `https://${host}/`, nota: 94, hallazgos: [{ peso: "importante" }] }));
  };
  viejo("bar.example"); viejo("otra.example");
  assert.equal(leerExamen("bar.example")?.nota, 80);
  quitarExamen("bar.example");
  assert.equal(leerExamen("bar.example"), undefined);
  for (const raro of ["..", ".", "nada.example"]) quitarExamen(raro);
  assert.ok(existsSync(join(d, "otra.example", "examen.json")), "los demás se quedan");
});
