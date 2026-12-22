// Pruebas de la nota del examen de una web (ronda 8, función 6).
import { test } from "node:test";
import assert from "node:assert/strict";
import { puntuar, veredicto, type PaginaVisitada, type Visita } from "./puntuar.js";

const pagina = (x: Partial<PaginaVisitada> = {}): PaginaVisitada => ({
  ruta: "/", estado: 200, titulo: "Panadería Luna", descripcion: "Pan de leña", h1: 1, idioma: "es", viewport: true, noindex: false, compartir: true,
  fotos: 3, fotosSinAlt: 0, fotosGrandes: 0, bytes: 500_000, segundos: 1, desborda: 0, rotos: [], erroresJs: 0, accesibilidad: {}, terceros: [], cookiesDeFuera: [],
  formularios: 0, telefonos: 1, enlacesTel: 1, enlaces: ["Aviso legal /legal", "Privacidad /privacidad"], negocio: true, anio: 2026, ...x,
});
const visita = (paginas: PaginaVisitada[], x: Partial<Visita> = {}): Visita => ({ url: "https://luna.example/", fecha: "2026-12-22T10:00:00Z", https: true, redirigeAHttps: true, sitemap: true, paginas, enlacesRotos: [], candadoDias: 80, dominioDias: 200, ...x });
const que = (v: Visita) => puntuar(v).hallazgos.map((h) => h.que).join("\n");

test("puntuar: una web sin nada mal saca un 100 y dice lo que está bien", () => {
  const e = puntuar(visita([pagina(), pagina({ ruta: "/carta", titulo: "Carta" })]));
  assert.equal(e.nota, 100);
  assert.deepEqual(e.hallazgos, []);
  assert.ok(e.bien.length >= 6);
});

test("puntuar: lo importante va primero, y cada cosa baja solo la nota de su apartado", () => {
  const e = puntuar(visita([pagina({ viewport: false, fotosSinAlt: 1 })]));
  assert.deepEqual(e.hallazgos.map((h) => [h.area, h.peso]), [["movil", "importante"], ["todos", "detalle"]]);
  assert.deepEqual(e.areas.map((a) => a.nota), [100, 65, 100, 100, 100, 94]);
  assert.equal(e.nota, 93);
});

test("puntuar: la web que no se abre saca un 0, no un 80 por lo que no se pudo mirar", () => {
  const e = puntuar(visita([pagina({ estado: 500 })]));
  assert.equal(e.nota, 0);
  assert.match(e.hallazgos[0].que, /portada no se abre/);
});

test("puntuar: encuentra lo que más importa a un negocio", () => {
  assert.match(que(visita([pagina({ noindex: true })])), /no la enseñe/);
  assert.match(que(visita([pagina({ enlaces: ["Inicio /"] })])), /aviso legal/);
  assert.match(que(visita([pagina({ formularios: 1, enlaces: ["Condiciones /c"] })])), /política de privacidad/);
  assert.match(que(visita([pagina({ cookiesDeFuera: ["doubleclick.net"] })])), /cookies de otras empresas/);
  assert.match(que(visita([pagina({ enlacesTel: 0 })])), /no se puede pulsar para llamar/);
  assert.match(que(visita([pagina({ anio: 2021 })])), /© 2021/);
  assert.match(que(visita([pagina()], { dominioDias: 10 })), /dominio caduca en 10 días/);
  assert.match(que(visita([pagina(), pagina({ ruta: "/b" })])), /2 páginas tienen el mismo título/);
  assert.match(que(visita([pagina({ bytes: 8 * 1048576 })])), /8,0 MB/);
  assert.match(que(visita([pagina({ accesibilidad: { "color-contrast": 1, "image-alt": 3, region: 1 } })])), /textos que se leen mal.*\(1 sitio\)[\s\S]*1 cosa más/);
});

test("veredicto: una palabra para cada nota", () => {
  assert.deepEqual([100, 75, 60, 20].map((n) => veredicto(n).tono), ["bien", "bien", "aviso", "mal"]);
});
