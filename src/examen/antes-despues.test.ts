// Pruebas del «antes y después» de una web (ronda 17).
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { compararAntes, guardarElPrimero, htmlDelAntes } from "./antes-despues.js";
import type { PaginaVisitada, Visita } from "./puntuar.js";

const pagina = (o: Partial<PaginaVisitada> = {}): PaginaVisitada => ({ ruta: "/", estado: 200, titulo: "Bar", descripcion: "d", h1: 1, idioma: "es", viewport: true, noindex: false, compartir: true, fotos: 9, fotosSinAlt: 0, fotosGrandes: 0, bytes: 1048576, segundos: 1, desborda: 0, rotos: [], erroresJs: 0, accesibilidad: {}, terceros: [], cookiesDeFuera: [], formularios: 0, telefonos: 0, enlacesTel: 0, enlaces: ["Aviso legal /aviso-legal"], negocio: true, ...o });
const visita = (fecha: string, ps: PaginaVisitada[], o: Partial<Visita> = {}): Visita => ({ url: "https://bar.example/", fecha, https: true, sitemap: true, paginas: ps, enlacesRotos: [], ...o });

const antes = visita("2026-11-03T10:00:00Z", [pagina({ bytes: 7 * 1048576, fotosSinAlt: 8, compartir: false }), pagina({ ruta: "/x", estado: 404 })], { https: false });

test("antes y después: qué se ha arreglado, qué ha mejorado y qué queda", () => {
  const c = compararAntes(antes, visita("2026-12-23T10:00:00Z", [pagina({ bytes: 3 * 1048576, fotosSinAlt: 2, h1: 0 })]));
  assert.deepEqual(c.arreglado.map((h) => h.id).sort(), ["caidas", "candado", "compartir"]);
  // sigue pesando, pero menos: no se dice que está arreglado ni se calla lo ganado
  assert.deepEqual(c.mejorado.map((m) => [m.antes.id, m.ahora.peso]), [["peso", "medio"], ["fotos-sin-alt", "detalle"]]);
  assert.deepEqual(c.queda.map((h) => h.id), ["sin-h1"]);
  assert.ok(c.ahora.nota > c.antes.nota);
});

test("antes y después: las dos se puntúan con las reglas de hoy, a partir de lo que se midió", () => {
  const c = compararAntes(antes, antes);
  assert.equal(c.antes.nota, c.ahora.nota);
  assert.equal(c.arreglado.length + c.mejorado.length, 0);
});

test("antes y después: si la portada no se abrió ese día, no se da nada por arreglado", () => {
  const caida = visita("2026-12-23T10:00:00Z", [pagina({ estado: 599 })]);
  assert.deepEqual(compararAntes(antes, caida).arreglado, []);
  // y al revés: sin poder ver cómo estaba, solo cuenta que ahora se abre
  assert.deepEqual(compararAntes(caida, visita("2026-12-24T10:00:00Z", [pagina()])).arreglado.map((h) => h.id), ["portada"]);
});

test("el primer examen se guarda entero, con su captura, y no lo pisan los siguientes", () => {
  const d = mkdtempSync(join(tmpdir(), "antes-"));
  guardarElPrimero(d); // todavía no hay ninguno: no falla
  assert.ok(!existsSync(join(d, "antes.json")));
  writeFileSync(join(d, "examen.json"), "uno");
  writeFileSync(join(d, "movil.jpg"), "foto uno");
  guardarElPrimero(d);
  writeFileSync(join(d, "examen.json"), "dos");
  writeFileSync(join(d, "movil.jpg"), "foto dos");
  guardarElPrimero(d);
  assert.equal(readFileSync(join(d, "antes.json"), "utf-8"), "uno");
  assert.equal(readFileSync(join(d, "antes.jpg"), "utf-8"), "foto uno");
});

test("la hoja: en palabras del cliente, con lo escrito a mano y sin colar código", () => {
  const c = compararAntes(antes, visita("2026-12-23T10:00:00Z", [pagina({ h1: 0 })]));
  const h = htmlDelAntes(c, { nombre: "Webs <b>Ana</b>" }, { hecho: "Fotos nuevas de la carta\n\n<script>x</script>", queda: true });
  assert.match(h, /Antes/);
  assert.match(h, /Fotos nuevas de la carta/);
  assert.match(h, /&lt;script&gt;/);
  assert.doesNotMatch(h, /<script>|<b>Ana/);
  assert.match(h, /Lo que queda/);
  assert.doesNotMatch(htmlDelAntes(c, {}, { queda: false }), /Lo que queda/);
});

test("todo lo que puede encontrar el examen tiene su frase para cuando está arreglado", async () => {
  const { fraseArreglado } = await import("./antes-despues.js");
  const { ACCESIBILIDAD } = await import("./puntuar.js");
  const ids = [...readFileSync("src/examen/puntuar.ts", "utf-8").matchAll(/\bmal\("([\w-]+)"/g)].map((m) => m[1]);
  assert.ok(ids.length > 25);
  for (const id of [...ids, ...Object.keys(ACCESIBILIDAD).map((r) => `axe-${r}`)]) assert.ok(fraseArreglado(id), id);
});
