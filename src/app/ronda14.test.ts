// Las pantallas de la ronda 14: clientes y cobros, la maqueta, la hoja de encargo y el cartel de reseñas.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const d = mkdtempSync(join(tmpdir(), "r14-"));
process.env.CLIENTES = join(d, "clientes.json");
process.env.MAQUETAS = join(d, "maquetas");
process.env.WEBS_NUEVAS = d;

test("clientes: de apuntarlo a cobrar, y lo de hoy se marca desde Pendiente", async () => {
  const { anadirCliente, cambiarCliente, leerClientes, paginaClientes, pendientesDeClientes } = await import("./paginas/clientes.js");
  assert.equal(anadirCliente({ nombre: "Bar <Olmo>" }), "/herramientas/clientes#bar-olmo");
  cambiarCliente("bar-olmo", "fase", { fase: "2" });
  assert.match(paginaClientes(), /Bar &lt;Olmo&gt;[^]*Sacar la hoja de encargo/);
  cambiarCliente("bar-olmo", "trato", { precio: "450,50", aCuenta: "50" });
  const [cobro] = pendientesDeClientes();
  assert.match(cobro.que, /Cobrar 225,25 €/);
  assert.deepEqual(cobro.accion, { texto: "Pagado", ruta: "/herramientas/clientes/bar-olmo/pago/0?desde=pendiente" });
  assert.equal(cambiarCliente("bar-olmo", "pago/0", {}, "pendiente"), "/pendiente");
  assert.deepEqual(pendientesDeClientes(), []);
  cambiarCliente("bar-olmo", "pago/0", {}); // «Deshacer»: un clic de más no pierde nada
  assert.equal(pendientesDeClientes().length, 1);
  // lo que no vale no cambia nada
  const antes = JSON.stringify(leerClientes());
  for (const [q, v] of [["fase", { fase: "99" }], ["siguiente", { que: "x", fecha: "ayer" }], ["pago/7", {}]] as const) cambiarCliente("bar-olmo", q, v as Record<string, string>);
  assert.equal(JSON.stringify(leerClientes()), antes);
  // el segundo pago, cuando la web está lista y antes de publicarla
  assert.match(paginaClientes(), /Hacer su web[^]*Ya está lista: cobrarlo/);
  const { RUTAS } = await import("./rutas.js");
  for (const [, a] of paginaClientes().matchAll(/action="([^"]+)"/g)) assert.ok(RUTAS.some((r) => r.metodo === "POST" && r.patron.test(a)), `el botón lleva a una dirección que no existe: ${a}`);
  cambiarCliente("bar-olmo", "cobrar/1", {});
  assert.equal(pendientesDeClientes().length, 2);
  // el camino de cinco puntos ocupa la ficha: otra pieza con el mismo nombre lo dejaba en 88 píxeles, con las letras encima
  const b = await (await import("playwright")).chromium.launch();
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
    await p.setContent(`<style>${readFileSync("src/app/estatico/estilos.css", "utf-8")}</style>${paginaClientes()}`);
    assert.ok((await p.locator("ol.camino").boundingBox())!.width > 600);
  } finally {
    await b.close();
  }
  cambiarCliente("bar-olmo", "quitar", {});
  assert.deepEqual(leerClientes(), []);
});

test("maqueta: guarda la foto, se descarga entera en un archivo, se convierte en web y no pisa nada", async () => {
  const { archivoMaqueta, borrarMaqueta, convertirMaqueta, fotoMaqueta, guardarFoto, paginaMaqueta } = await import("./paginas/maqueta.js");
  assert.equal(guardarFoto({ foto: "data:image/jpeg;base64,PHNjcmlwdD4=" }), undefined, "solo fotos de verdad");
  const { id } = guardarFoto({ foto: `data:image/jpeg;base64,${readFileSync("plantillas/web-nueva/img/subidas/portada.jpg").toString("base64")}` })!;
  const v = { nombre: "Taller Peñas", sector: "taller", fotos: `${id},../../../secreto` };
  const a = archivoMaqueta(v);
  assert.equal(a.nombre, "taller-penas.html");
  assert.match(a.datos.toString(), /src="data:image\/jpeg;base64,/);
  assert.match(paginaMaqueta({ ver: "taller-penas" }), /value="Taller Peñas"/);
  assert.match(paginaMaqueta({ cliente: "Taller Peñas" }), new RegExp(`value="${id}"`), "desde la ficha del cliente se abre la que ya se le hizo");
  assert.match(convertirMaqueta({ ...v, servicios: "Una reparación con un nombre larguísimo que no cabe de ninguna manera, 9 €" }), /role="alert">Esto no cabe en su panel/);
  assert.match(convertirMaqueta(v), /La web de Taller Peñas ya existe/);
  assert.ok(existsSync(join(d, "web-taller-penas", "img/subidas/foto-1.jpg")));
  assert.match(convertirMaqueta(v), /Ya hay una carpeta/);
  borrarMaqueta("taller-penas");
  assert.equal(fotoMaqueta(id), undefined, "al borrarla se van sus fotos");
  assert.ok(existsSync(join(d, "web-taller-penas")), "su web no se toca");
});

test("reseñas y encargo: sin un enlace bueno no hay cartel, y el presupuesto se abre ya en la hoja de encargo", async () => {
  const { pdfResenas } = await import("./paginas/resenas.js");
  const { paginaNueva } = await import("./paginas/nueva.js");
  const r = await pdfResenas({ cliente: "Bar Olmo", enlace: "g.page/r/x" });
  assert.ok("html" in r && r.estado === 400);
  assert.match(r.html, /empiece por https/);
  assert.match(paginaNueva("Bar Olmo", "encargo"), /value="encargo" checked/);
});

test("lo que falta del cliente: sale elegida la web de su presupuesto", async () => {
  const { apuntarPresupuesto } = await import("./paginas/clientes.js");
  const { paginaMaterial } = await import("./paginas/material.js");
  apuntarPresupuesto("Casa Retama", { centimos: 83490, aCuenta: 50, cuota: 3000, pantalla: "nueva", valores: { tipo: "2" } });
  assert.match(paginaMaterial("Casa Retama"), /<option selected>Restaurante/);
  assert.doesNotMatch(paginaMaterial("Otro"), /<option selected>/);
});
