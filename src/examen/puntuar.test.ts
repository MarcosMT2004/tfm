// Pruebas de la nota del examen de una web (ronda 8, función 6).
import { test } from "node:test";
import assert from "node:assert/strict";
import { conTope, puntuar, veredicto, type PaginaVisitada, type Visita } from "./puntuar.js";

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
  assert.equal(e.nota, 80); // la media da 93, pero con algo importante sin arreglar no puede salir «Muy bien»
});

test("conTope: cuantas más cosas importantes sin arreglar, más baja es la nota que puede sacar", () => {
  const n = (k: number) => Array.from({ length: k }, () => ({ peso: "importante" as const }));
  assert.deepEqual([0, 1, 2, 3, 9].map((k) => conTope(95, n(k))), [95, 80, 65, 50, 50]);
  assert.equal(conTope(41, n(1)), 41);
  assert.equal(conTope(95, [{ peso: "detalle" }]), 95);
  assert.equal(puntuar(visita([pagina({ noindex: true })])).nota, 80, "no sale en Google");
});

test("puntuar: la web que no se abre saca un 0, no un 80 por lo que no se pudo mirar", () => {
  const e = puntuar(visita([pagina({ estado: 500 })]));
  assert.equal(e.nota, 0);
  assert.match(e.hallazgos[0].que, /portada no se abre/);
});

test("puntuar: si hay páginas que dan error, no dice a la vez que todos los enlaces funcionan", () => {
  const e = puntuar(visita([pagina(), pagina({ ruta: "/mapa", estado: 404 })]));
  assert.match(e.hallazgos[0].que, /página da error/);
  assert.doesNotMatch(e.bien.join(), /enlaces/);
});

test("puntuar: encuentra lo que más importa a un negocio", () => {
  assert.match(que(visita([pagina({ noindex: true })])), /no la enseñe/);
  assert.match(que(visita([pagina({ enlaces: ["Inicio /"] })])), /aviso legal/);
  assert.match(que(visita([pagina({ formularios: 1, enlaces: ["Condiciones /c"] })])), /política de privacidad/);
  assert.match(que(visita([pagina({ cookiesDeFuera: ["doubleclick.net"] })])), /cookies de otras empresas/);
  assert.match(que(visita([pagina({ enlacesTel: 0 })])), /no se puede pulsar para llamar/);
  assert.match(que(visita([pagina({ anio: 2021 })])), /© 2021/);
  assert.match(que(visita([pagina()], { dominioDias: 10 })), /dominio caduca en 10 días/);
  assert.match(que(visita([pagina()], { dominioDias: -5 })), /dominio caducó hace 5 días/);
  assert.match(que(visita([pagina(), pagina({ ruta: "/b" })])), /2 páginas tienen el mismo título/);
  assert.match(que(visita([pagina({ bytes: 8 * 1048576 })])), /8,0 MB/);
  assert.match(que(visita([pagina({ accesibilidad: { "color-contrast": 1, "image-alt": 3, region: 1 } })])), /textos que se leen mal.*\(1 sitio\)[\s\S]*1 cosa más/);
});

test("veredicto: una palabra para cada nota", () => {
  assert.deepEqual([100, 75, 60, 20].map((n) => veredicto(n).tono), ["bien", "bien", "aviso", "mal"]);
});
