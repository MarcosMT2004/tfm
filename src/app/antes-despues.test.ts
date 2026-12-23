// Pruebas de la pantalla «Antes y después» (ronda 17), con exámenes en una carpeta temporal.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.EXAMENES = mkdtempSync(join(tmpdir(), "examenes-"));
const { puntuar } = await import("../examen/puntuar.js");
const { empezarDeNuevo, hojaAntes, paginaAntes } = await import("./paginas/antes-despues.js");
const { paginaExamen } = await import("./paginas/herramientas.js");

const guardar = (host: string, archivo: string, fecha: string, https: boolean) => {
  const v = { url: `https://${host}/`, fecha, https, sitemap: false, enlacesRotos: [], paginas: [{ ruta: "/", estado: 200, titulo: "t", descripcion: "d", h1: 1, idioma: "es", viewport: true, noindex: false, compartir: https, fotos: 0, fotosSinAlt: 0, fotosGrandes: 0, bytes: 9, segundos: 1, desborda: 0, rotos: [], erroresJs: 0, accesibilidad: {}, terceros: [], cookiesDeFuera: [], formularios: 0, telefonos: 0, enlacesTel: 0, enlaces: [], negocio: false }] };
  mkdirSync(join(process.env.EXAMENES!, host), { recursive: true });
  writeFileSync(join(process.env.EXAMENES!, host, archivo), JSON.stringify({ ...puntuar(v), visita: v }));
};

test("con un solo examen todavía no hay «antes», y la pantalla dice qué hacer", () => {
  guardar("bar.example", "examen.json", "2026-12-23T10:00:00Z", true);
  assert.match(paginaAntes("bar.example", {})!, /Todavía no hay un «antes»/);
  assert.match(paginaExamen("bar.example")!, /Cuando la arregles, examínala otra vez/);
  assert.equal(hojaAntes("bar.example", {}), undefined);
  assert.equal(paginaAntes("no-existe.example", {}), undefined);
  assert.equal(paginaAntes("..", {}), undefined);
});

test("con dos, sale la hoja y el botón en el examen; también contra la web vieja con otra dirección", () => {
  guardar("bar.example", "antes.json", "2026-11-03T10:00:00Z", false);
  assert.match(hojaAntes("bar.example", { hecho: "Carta nueva" })!, /Carta nueva[^]*Tiene candado/);
  assert.match(paginaExamen("bar.example")!, /href="\/herramientas\/examen\/bar\.example\/antes">Antes y después/);
  guardar("viejo.example", "examen.json", "2025-01-01T10:00:00Z", false);
  assert.match(hojaAntes("bar.example", { otra: "viejo.example" })!, /1 de enero de 2025/);
  assert.equal(hojaAntes("bar.example", { otra: "../../datos" }), undefined);
});

test("empezar otro trabajo: el examen de hoy pasa a ser el «antes»", () => {
  empezarDeNuevo("bar.example");
  const antes = JSON.parse(readFileSync(join(process.env.EXAMENES!, "bar.example", "antes.json"), "utf-8"));
  assert.equal(antes.fecha, "2026-12-23T10:00:00Z");
  assert.ok(!existsSync(join(process.env.EXAMENES!, "bar.example", "hecho.txt")));
  // si no se ha ganado nada, se avisa antes de enseñársela a nadie
  assert.match(paginaAntes("bar.example", {})!, /no saca más nota que antes/);
});
