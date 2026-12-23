// Pruebas de comparar webs (ronda 9, función 4).
import { test } from "node:test";
import assert from "node:assert/strict";
import { compararWebs, conHistorial, htmlDeLaComparacion, type ExamenGuardado } from "./comparar.js";
import type { PaginaVisitada } from "./puntuar.js";

const pagina = (o: Partial<PaginaVisitada> = {}): PaginaVisitada => ({ ruta: "/", estado: 200, titulo: "t", descripcion: "d", h1: 1, idioma: "es", viewport: true, noindex: false, compartir: true, fotos: 1, fotosSinAlt: 0, fotosGrandes: 0, bytes: 1048576, segundos: 1, desborda: 0, rotos: [], erroresJs: 0, accesibilidad: {}, terceros: [], cookiesDeFuera: [], formularios: 0, telefonos: 1, enlacesTel: 1, enlaces: ["Aviso legal /aviso-legal"], negocio: true, ...o });
const web = (url: string, notas: number[], p: Partial<PaginaVisitada> = {}, fecha = "2026-12-22T10:00:00Z"): ExamenGuardado => ({
  url, fecha, nota: Math.round(notas.reduce((a, b) => a + b) / notas.length), hallazgos: [], bien: [], paginas: 1,
  areas: notas.map((nota, i) => ({ id: (["funciona", "movil"] as const)[i], nombre: ["Funciona", "En el móvil"][i], nota })),
  visita: { url, fecha, https: true, sitemap: true, paginas: [pagina(p), pagina({ ruta: "/rota", estado: 404, viewport: false, titulo: "" })], enlacesRotos: [] },
});

test("comparar: quién gana en cada apartado, y lo que tienen las otras y la primera no", () => {
  const c = compararWebs([web("https://www.bar.es/", [50, 90], { enlacesTel: 0 }), web("https://rival.es/", [80, 90])]);
  assert.deepEqual(c.webs.map((w) => w.host), ["bar.es", "rival.es"]);
  assert.deepEqual(c.areas[0], { nombre: "Funciona", notas: [50, 80], mejores: [1] });
  assert.deepEqual(c.areas[1].mejores, []); // empatadas todas: no gana nadie
  assert.deepEqual(c.leFalta, ["Se puede llamar con un toque"]);
});

test("historial: cada examen nuevo guarda la nota del anterior, y el mismo día se queda la última", () => {
  const uno = web("https://bar.es/", [50, 50], {}, "2026-12-01T10:00:00Z");
  const h = conHistorial(undefined, uno);
  assert.deepEqual(h, []);
  const dos = web("https://bar.es/", [80, 80], {}, "2026-12-20T10:00:00Z");
  const h2 = conHistorial({ ...uno, historial: h }, dos);
  assert.deepEqual(h2.map((x) => x.nota), [50]);
  // el examen repetido el mismo día no borra el «antes» bueno ni añade otro
  assert.deepEqual(conHistorial({ ...dos, historial: h2 }, web("https://bar.es/", [90, 90], {}, "2026-12-20T18:00:00Z")).map((x) => x.nota), [50]);
  // las 23:30 del 20 en España y las 0:30 del 21 son días distintos, aunque para el reloj mundial sean el mismo
  assert.equal(conHistorial(web("https://bar.es/", [80, 80], {}, "2026-12-20T22:30:00Z"), web("https://bar.es/", [90, 90], {}, "2026-12-20T23:30:00Z")).length, 1);
});

test("PDF: escapa lo que viene de fuera y dice quién va primero", () => {
  const h = htmlDeLaComparacion(compararWebs([web("https://bar.es/", [50, 90]), web("https://rival.es/", [80, 90])]), { nombre: "<b>Yo</b>" }, "2026-12-22T10:00:00Z");
  assert.match(h, /&lt;b&gt;Yo/);
  assert.match(h, /bar\.es[\s\S]*rival\.es/);
});
