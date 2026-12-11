// Pruebas de la app del Guardián (npm test). Sin red: lo que lee GitHub se prueba con datos guardados.
import { test } from "node:test";
import assert from "node:assert/strict";
import { deflateRawSync } from "node:zlib";
import { readFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { leerZip } from "./zip.js";
import { avisoAResultado, avisoDelRegistro } from "./aviso.js";
import { campoLegible, explicarCausa, reglaLegible, resumenDeMarkdown } from "./explicar.js";
import { idDesde, repoDesde } from "./registro.js";
import { esc, haceCuanto, html, markdown } from "./vista.js";
import { tituloLegible } from "./paginas/webs.js";
import { crearServidor } from "./servidor.js";

/** Un ZIP mínimo con un archivo guardado tal cual y otro comprimido, como los artefactos de GitHub. */
function hacerZip(archivos: [string, string, boolean][]): Buffer {
  const locales: Buffer[] = [];
  const indice: Buffer[] = [];
  let pos = 0;
  for (const [nombre, texto, comprimir] of archivos) {
    const datos = comprimir ? deflateRawSync(Buffer.from(texto)) : Buffer.from(texto);
    const n = Buffer.from(nombre);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(comprimir ? 8 : 0, 8);
    local.writeUInt32LE(datos.length, 18);
    local.writeUInt32LE(Buffer.byteLength(texto), 22);
    local.writeUInt16LE(n.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(comprimir ? 8 : 0, 10);
    central.writeUInt32LE(datos.length, 20);
    central.writeUInt32LE(Buffer.byteLength(texto), 24);
    central.writeUInt16LE(n.length, 28);
    central.writeUInt32LE(pos, 42);
    locales.push(local, n, datos);
    indice.push(central, n);
    pos += 30 + n.length + datos.length;
  }
  const tamIndice = indice.reduce((s, b) => s + b.length, 0);
  const fin = Buffer.alloc(22);
  fin.writeUInt32LE(0x06054b50, 0);
  fin.writeUInt16LE(archivos.length, 8);
  fin.writeUInt16LE(archivos.length, 10);
  fin.writeUInt32LE(tamIndice, 12);
  fin.writeUInt32LE(pos, 16);
  return Buffer.concat([...locales, ...indice, fin]);
}

test("leerZip: archivos guardados tal cual y comprimidos", () => {
  const zip = hacerZip([
    ["aviso.md", "# ⛔ Tu cambio no se ha publicado\n", false],
    ["resultado.json", JSON.stringify({ veredicto: "frenado" }).repeat(20), true],
  ]);
  const a = leerZip(zip);
  assert.equal(a.get("aviso.md")!.toString(), "# ⛔ Tu cambio no se ha publicado\n");
  assert.match(a.get("resultado.json")!.toString(), /^\{"veredicto":"frenado"\}/);
  assert.throws(() => leerZip(Buffer.from("no soy un zip, solo texto normal y corriente")));
});

test("avisoAResultado: un aviso real del Guardián (decimal en Ajat)", () => {
  const r = avisoAResultado(readFileSync("resultados/guardian/ajat-decimal.md", "utf-8"));
  assert.equal(r.veredicto, "frenado");
  assert.equal(r.avisos.length, 1);
  assert.equal(r.avisos[0].grave, true);
  assert.match(r.avisos[0].donde, /Ordre d'affichage/);
  assert.match(r.avisos[0].que, /número entero/);
  assert.equal(r.avisos[0].hacer, "quita los decimales");
  assert.deepEqual(r.cambios.map((c) => [c.antes, c.despues]), [["«5»", "«5.5»"]]);
});

test("avisoAResultado: cambio publicado y aviso leve", () => {
  assert.equal(avisoAResultado(readFileSync("resultados/guardian/victor-telefono.md", "utf-8")).veredicto, "publicado");
  const leve = avisoAResultado(readFileSync("resultados/guardian/victor-palabra-larga.md", "utf-8"));
  assert.equal(leve.veredicto, "publicado-con-avisos");
  assert.ok(leve.avisos.length >= 1 && leve.avisos.every((a) => !a.grave));
});

test("avisoDelRegistro: saca el aviso del registro de GitHub Actions", () => {
  const registro = [
    "2026-12-11T03:35:10.8137096Z ##[endgroup]",
    "2026-12-11T03:35:12.2637969Z Guardián · la web · 1 campos cambiados",
    "2026-12-11T03:35:36.8403124Z # ⛔ Tu cambio en la web no se ha publicado",
    "2026-12-11T03:35:36.8403769Z ",
    "2026-12-11T03:35:36.8407042Z - **Correo:** hay código. **Qué hacer:** quítalo.",
    "2026-12-11T03:35:36.8433878Z (25 s)",
    "2026-12-11T03:35:36.8877332Z ##[error]Process completed with exit code 1.",
  ].join("\n");
  const aviso = avisoDelRegistro(registro)!;
  assert.match(aviso, /^# ⛔/);
  assert.doesNotMatch(aviso, /25 s|##\[/);
  assert.equal(avisoAResultado(aviso).avisos[0].donde, "Correo");
  assert.equal(avisoDelRegistro("nada que ver"), undefined);
});

test("explicar: frases en palabras normales", () => {
  assert.equal(campoLegible("cacaoteros-del-bosque.contacto.canales[0].nombre"), "Contacto › Canales › Nombre");
  const f = explicarCausa({ tipoCampo: "string", cambio: "vaciar", rotura: "no-publica", realista: true, campos: ["inicio.hero.titulo"], ejemplo: "", detalle: "" });
  assert.equal(f.frase, "Si el cliente deja vacío «Hero › Titulo», la web no se publica y el cliente no se entera.");
  assert.equal(f.solucion, "hacerlo obligatorio en el panel");
  assert.equal(f.grave, true);
  const leve = explicarCausa({ tipoCampo: "string", cambio: "larguisimo", rotura: "se-sale", realista: true, campos: ["a.x", "a.y", "?"], ejemplo: "", detalle: "" });
  assert.equal(leve.grave, false);
  assert.match(leve.frase, /«X» o «Y» \(y 1 campo parecido\)/);
  assert.equal(reglaLegible({ campo: "", clave: "list.min", valor: 1, porque: "", origen: "" }), "Al menos 1 elemento");
});

test("resumenDeMarkdown: lee un informe real del Cliente Torpe", () => {
  const r = resumenDeMarkdown(readFileSync("resultados/federacion-kit/informe.md", "utf-8"));
  assert.ok(r.probados > 0 && r.campos > 0);
  assert.ok(r.rompenRealistas <= r.rompen);
  assert.ok(r.causas.some((c) => c.realista));
  assert.ok(r.causas.every((c) => c.tipoCampo && c.cambio && c.rotura));
});

test("registro: repositorios e identificadores", () => {
  assert.equal(repoDesde("MarcosMT2004/tfm"), "MarcosMT2004/tfm");
  assert.equal(repoDesde("https://github.com/k1n0b0n/ajat-mairie.git"), "k1n0b0n/ajat-mairie");
  assert.equal(repoDesde("git@github.com:a/b.git"), "a/b");
  assert.equal(repoDesde("C:\\Users\\marcu\\web"), undefined);
  assert.equal(idDesde("Web de Ánà Pérez"), "web-de-ana-perez");
  assert.equal(idDesde("web", ["web", "web-2"]), "web-3");
});

test("vista: todo lo de fuera se escapa", () => {
  assert.equal(esc(`<img src=x onerror="alert(1)">`), "&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
  assert.equal(String(html`<p>${"<b>"}</p>`), "<p>&lt;b&gt;</p>");
  assert.equal(String(html`<p>${html`<b>${"&"}</b>`}</p>`), "<p><b>&amp;</b></p>");
  const md = String(markdown("# Hola\n\n- **uno** <script>x</script>\n- [enlace](javascript:alert(1))"));
  assert.doesNotMatch(md, /<script>|href="javascript/);
  assert.match(md, /<strong>uno<\/strong>/);
  assert.equal(haceCuanto(Date.now() - 5 * 60_000), "hace 5 min");
  assert.equal(tituloLegible("Update datos/fotografia.json (via Pages CMS)"), "Cambio desde el panel en fotografia.json");
});

test("vista: esc() escapa los cinco caracteres peligrosos y nada más", () => {
  // Los cinco que pueden romper el HTML o colar código: & < > " '
  assert.equal(esc(`& < > " '`), "&amp; &lt; &gt; &quot; &#39;");
  // El texto normal (con tildes, eñes y emojis) sale igual.
  assert.equal(esc("Peluquería Víctor · 30 € 💈"), "Peluquería Víctor · 30 € 💈");
  // Lo ya escapado se vuelve a escapar: así nunca se «desescapa» por error.
  assert.equal(esc("&amp;"), "&amp;amp;");
  // Valores que no son texto: vacío para null/undefined; el resto, convertido a texto.
  assert.equal(esc(null), "");
  assert.equal(esc(undefined), "");
  assert.equal(esc(0), "0");
  assert.equal(esc(false), "false");
  // Un atributo no se puede cerrar desde dentro con comillas simples ni dobles.
  assert.equal(String(html`<a title="${`x" onclick="y`}">`), `<a title="x&quot; onclick=&quot;y">`);
  assert.equal(String(html`<a title='${"x' onclick='y"}'>`), "<a title='x&#39; onclick=&#39;y'>");
  // En la plantilla html``: las listas se escapan elemento a elemento; false y null no pintan nada.
  assert.equal(String(html`<p>${["<i>", html`<b>ok</b>`]}</p>`), "<p>&lt;i&gt;<b>ok</b></p>");
  assert.equal(String(html`<p>${false}${null}${undefined}</p>`), "<p></p>");
});

test("servidor: páginas que no necesitan GitHub", async () => {
  const s = crearServidor().listen(0, "127.0.0.1");
  await new Promise((ok) => s.once("listening", ok));
  const base = `http://127.0.0.1:${(s.address() as AddressInfo).port}`;
  try {
    const anadir = await fetch(`${base}/anadir`);
    assert.equal(anadir.status, 200);
    assert.match(await anadir.text(), /Añadir web/);
    const informe = await fetch(`${base}/web/federacion-kit/informe`);
    assert.equal(informe.status, 200);
    assert.match(await informe.text(), /Si el cliente/);
    assert.equal((await fetch(`${base}/web/no-existe`)).status, 404);
    assert.equal((await fetch(`${base}/estatico/estilos.css`)).headers.get("content-type"), "text/css; charset=utf-8");
    assert.equal((await fetch(`${base}/estatico/../../registro.ts`)).status, 404);
    const mal = await fetch(`${base}/anadir`, { method: "POST", body: new URLSearchParams({ origen: "esto no es nada" }), redirect: "manual" });
    assert.equal(mal.status, 400);
    assert.match(await mal.text(), /No reconozco/);
  } finally {
    s.close();
  }
});
