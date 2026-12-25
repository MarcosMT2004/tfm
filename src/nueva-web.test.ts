// Pruebas de la mejora 1 (npm test): una web nueva sale ya con el panel, sus límites y el Guardián puestos.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { crearWeb, idDe } from "./nueva-web.js";
import { leerConfig } from "./cliente-torpe/config.js";
import { leerPanel } from "./cliente-torpe/panel.js";

test("idDe: un nombre de cliente a un nombre de carpeta y de proyecto («Panadería Luna» → panaderia-luna)", () => {
  assert.equal(idDe("Panadería Luna"), "panaderia-luna");
  assert.equal(idDe("  Taller  Ñandú & Cía. "), "taller-nandu-cia");
  assert.equal(idDe(`Bar ${"á".repeat(300)}`).length, 58, "Cloudflare no admite más, y Windows tampoco una carpeta larguísima");
  assert.equal(idDe(`${"a".repeat(57)} b`), "a".repeat(57), "sin guion al final");
});

test("crearWeb: deja la web con panel, Guardián (los tres flujos), herramienta y su nombre puesto", () => {
  const d = join(mkdtempSync(join(tmpdir(), "nueva-")), "web");
  const archivos = crearWeb("Panadería Luna", d, ".");
  for (const f of [".pages.yml", ".guardian.json", "build.mjs", "datos/inicio.json", "LEEME.md", ".github/workflows/guardian.yml", ".github/workflows/mi-cambio.yml", ".github/workflows/deshacer.yml", ".guardian/herramienta/src/guardian/main.ts", ".guardian/herramienta/src/guardian/mi-cambio.ts", ".guardian/version.json"])
    assert.ok(existsSync(join(d, f)), `falta ${f}`);
  assert.ok(archivos.length > 20);
  // solo se publica lo revisado: los flujos lanzan «publicado.yml» y las instrucciones dicen esa rama
  for (const f of ["guardian", "mi-cambio", "actualizaciones"]) assert.match(readFileSync(join(d, `.github/workflows/${f}.yml`), "utf-8"), /FLUJO_PUBLICAR: "publicado\.yml"/, f);
  assert.ok(existsSync(join(d, ".github/workflows/publicado.yml")));
  assert.match(readFileSync(join(d, "LEEME.md"), "utf-8"), /producción `publicado`/);
  assert.equal(leerConfig(join(d, ".guardian.json")).nombre, "Panadería Luna");
  assert.match(readFileSync(join(d, "wrangler.jsonc"), "utf-8"), /"name": "panaderia-luna"/);
  assert.ok(!readFileSync(join(d, "datos/inicio.json"), "utf-8").includes("{{"));
  // el panel se lee y tiene límites en los textos
  const panel = leerPanel(d, ".pages.yml");
  const titulo = panel.campos.find((c) => c.ruta.join(".") === "titulo")!;
  assert.equal(titulo.def.required, true);
  assert.equal(titulo.def.options?.maxlength, 40);
  for (const f of panel.campos.filter((c) => c.def.type === "image")) assert.equal(f.def.options?.maxsize, "20MB", `${f.ruta.join(".")}: Cloudflare no publica archivos de más de 25 MB`);
});

test("crearWeb: no pisa una carpeta que ya tiene cosas", () => {
  const d = mkdtempSync(join(tmpdir(), "nueva-llena-"));
  writeFileSync(join(d, "index.html"), "mi web de verdad");
  assert.throws(() => crearWeb("Otra", d, "."), /ya tiene archivos/);
  assert.equal(readFileSync(join(d, "index.html"), "utf-8"), "mi web de verdad");
});

test("crearWeb: la web se genera, escapa lo que pega el cliente y para con un mensaje claro si falta algo", () => {
  const d = join(mkdtempSync(join(tmpdir(), "nueva-gen-")), "web");
  crearWeb("Panadería Luna", d, ".");
  execFileSync(process.execPath, ["build.mjs"], { cwd: d });
  const html = readFileSync(join(d, "dist/index.html"), "utf-8");
  assert.match(html, /<h1>Panadería Luna<\/h1>/);
  const datos = JSON.parse(readFileSync(join(d, "datos/inicio.json"), "utf-8"));
  writeFileSync(join(d, "datos/inicio.json"), JSON.stringify({ ...datos, lema: "<script>alert(1)</script>" }));
  execFileSync(process.execPath, ["build.mjs"], { cwd: d });
  assert.match(readFileSync(join(d, "dist/index.html"), "utf-8"), /&lt;script&gt;/);
  writeFileSync(join(d, "datos/inicio.json"), JSON.stringify({ ...datos, enlace_contacto: "javascript:alert(1)" }));
  execFileSync(process.execPath, ["build.mjs"], { cwd: d });
  assert.ok(!readFileSync(join(d, "dist/index.html"), "utf-8").includes("javascript:"));
  writeFileSync(join(d, "datos/inicio.json"), JSON.stringify({ ...datos, presentacion: "" }));
  assert.throws(() => execFileSync(process.execPath, ["build.mjs"], { cwd: d, stdio: "pipe" }), /Falta «presentacion»/);
});

test("la web nueva trae lo que pide Google y WhatsApp en cuanto se escribe su dirección", () => {
  const d = join(mkdtempSync(join(tmpdir(), "nueva-seo-")), "web");
  crearWeb("Panadería Luna", d, ".");
  const generar = () => execFileSync(process.execPath, ["build.mjs"], { cwd: d });
  const lee = (f: string) => readFileSync(join(d, "dist", f), "utf-8");
  generar();
  assert.doesNotMatch(lee("index.html"), /og:image/, "sin dirección no se puede: WhatsApp quiere la foto con la dirección entera");
  assert.ok(!existsSync(join(d, "dist/sitemap.xml")));
  const diseno = JSON.parse(readFileSync(join(d, "diseno.json"), "utf-8"));
  writeFileSync(join(d, "diseno.json"), JSON.stringify({ ...diseno, web: "https://panaderialuna.example/" }));
  generar();
  assert.match(lee("index.html"), /property="og:image" content="https:\/\/panaderialuna\.example\/img\/subidas\/portada\.jpg"/);
  const negocio = JSON.parse(lee("index.html").match(/ld\+json">(.*?)<\/script>/)![1]);
  assert.equal(negocio["@type"], "LocalBusiness");
  assert.equal(negocio.name, "Panadería Luna");
  assert.match(lee("sitemap.xml"), /<loc>https:\/\/panaderialuna\.example\/<\/loc>/);
  assert.match(lee("robots.txt"), /Sitemap: https:\/\/panaderialuna\.example\/sitemap\.xml/);
});

test("las páginas legales que se dejan en legal/ salen con el diseño de la web y enlazadas en el pie", () => {
  const d = join(mkdtempSync(join(tmpdir(), "nueva-legal-")), "web");
  crearWeb("Panadería Luna", d, ".");
  execFileSync(process.execPath, ["build.mjs"], { cwd: d });
  assert.doesNotMatch(readFileSync(join(d, "dist/index.html"), "utf-8"), /Aviso legal/);
  writeFileSync(join(d, "legal/aviso-legal.html"), "<h1>Aviso legal</h1><p>Titular: Luna</p>");
  execFileSync(process.execPath, ["build.mjs"], { cwd: d });
  assert.match(readFileSync(join(d, "dist/index.html"), "utf-8"), /<footer>[^]*<a href="\/aviso-legal\/">Aviso legal<\/a>/);
  const legal = readFileSync(join(d, "dist/aviso-legal/index.html"), "utf-8");
  assert.match(legal, /<title>Aviso legal · Panadería Luna<\/title>[^]*estilo\.css[^]*Titular: Luna/);
  writeFileSync(join(d, "legal/aviso-legal.html"), "<h1>Aviso legal</h1><mark>[FALTA: el NIF]</mark>");
  assert.throws(() => execFileSync(process.execPath, ["build.mjs"], { cwd: d, stdio: "pipe" }), /aviso-legal\.html.*FALTA: el NIF/);
});
