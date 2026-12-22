// «Enséñalo» (ronda 11, función 3), en el navegador: se rompe, se guarda y el Guardián de verdad lo frena.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { chromium } from "playwright";

process.env.GITHUB_API = "http://127.0.0.1:9";
process.env.GITHUB_TOKEN = "ghp_sinconexion";

test("la vista previa no se inventa nada: un campo vacío se queda vacío", async () => {
  const { vistaDemo } = await import("./paginas/demo.js");
  const h = vistaDemo({ titulo: "Bar", correo: "", precio0: "según mercado", plato0: "Pescado" });
  assert.match(h, /<h1>Bar<\/h1>/);
  assert.match(h, /undefined/, "así se vería de verdad en la web");
  assert.match(h, /NaN €/);
  assert.ok(!h.includes('href="/css'));
});

test("un texto pegado de Word se come la carta, y al guardarlo el Guardián lo frena", async () => {
  const { crearServidor } = await import("./servidor.js");
  const s = crearServidor().listen(0, "127.0.0.1");
  await new Promise((ok) => s.once("listening", ok));
  const b = await chromium.launch();
  try {
    const p = await b.newPage();
    await p.goto(`http://127.0.0.1:${(s.address() as AddressInfo).port}/herramientas/demo`);
    const movil = p.frameLocator(".movil-demo iframe");
    await movil.getByText("Gazpacho").waitFor();
    assert.ok(await movil.locator("img").evaluate((i: any) => i.naturalWidth > 0), "la foto se ve");
    await p.getByRole("button", { name: "Texto pegado de Word" }).click();
    await movil.getByText("Abrimos también los lunes").waitFor();
    assert.equal(await movil.getByText("Gazpacho").count(), 0);
    await p.getByRole("button", { name: "Guardar como el cliente" }).click();
    await p.getByText("esconde lo que viene detrás").first().waitFor({ timeout: 60_000 });
    // el aviso ya se lee en el registro, mientras trabaja; los dos móviles salen al acabar
    await p.locator(".dos-moviles.con-freno iframe").nth(1).waitFor();
    assert.equal(await p.locator(".dos-moviles.con-freno iframe").count(), 2);
  } finally {
    await b.close();
    s.close();
  }
});
