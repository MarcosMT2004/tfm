// Pruebas de la idea 1 de la tercera ronda (npm test): «¿se ve el cambio?».
import { test } from "node:test";
import assert from "node:assert/strict";
import { textoVisible } from "../cliente-torpe/metamorficas.js";
import { avisosDeVisibilidad, fragmento, porQueNoSeVe } from "./visible.js";

const ahora = new Date("2026-12-11T12:00:00Z");

test("fragmento: quita marcas de Markdown y HTML y se queda con el principio, sin espacios dobles", () => {
  assert.equal(fragmento("## Hola   **mundo** <b>bonito</b>"), "Hola mundo bonito");
  assert.equal(fragmento("[Enlace](https://x.es) final"), "Enlace final");
  assert.equal(fragmento("a".repeat(100)).length, 40);
});

test("porQueNoSeVe: fecha futura, borrador o nada claro", () => {
  assert.match(porQueNoSeVe({ date: "2026-12-12" }, ahora), /fecha .*12\/12\/2026/);
  assert.match(porQueNoSeVe({ fecha: "2027-01-01T00:00:00Z" }, ahora), /fecha/);
  assert.match(porQueNoSeVe({ draft: true }, ahora), /borrador/);
  assert.match(porQueNoSeVe({ titulo: "x", date: "2026-01-01" }, ahora), /no lo enseña/);
});

test("avisos: el texto antiguo se veía y el nuevo no → aviso (sin frenar) con la causa", () => {
  const avisos = avisosDeVisibilidad({
    cambios: [{ etiqueta: "Noticias «fiesta» › Título", archivo: "noticias/fiesta.md", antes: "Fiesta del pueblo", despues: "Gran fiesta del pueblo" }],
    textoAntes: "Inicio Fiesta del pueblo Contacto",
    textoDespues: "Inicio Contacto",
    datos: { "noticias/fiesta.md": { titulo: "Gran fiesta del pueblo", date: "2026-12-20" } },
    ahora,
  });
  assert.equal(avisos.length, 1);
  assert.equal(avisos[0].grave, false);
  assert.match(avisos[0].que, /no aparece/);
  assert.match(avisos[0].que, /fecha/);
});

test("avisos: si el texto antiguo tampoco se veía (campo que la web no enseña), no se avisa", () => {
  const avisos = avisosDeVisibilidad({
    cambios: [{ etiqueta: "Ajustes › Nota interna", archivo: "a.json", antes: "nota vieja", despues: "nota nueva" }],
    textoAntes: "Inicio",
    textoDespues: "Inicio",
    datos: {},
    ahora,
  });
  assert.deepEqual(avisos, []);
});

test("avisos: si el texto nuevo sale, no se avisa; los textos muy cortos no se miran", () => {
  const avisos = avisosDeVisibilidad({
    cambios: [
      { etiqueta: "Portada › Título", archivo: "a.json", antes: "Hola", despues: "Hola de nuevo" },
      { etiqueta: "Portada › Precio", archivo: "a.json", antes: "10 €", despues: "12" },
    ],
    textoAntes: "Hola 10 €",
    textoDespues: "Hola de nuevo",
    datos: {},
    ahora,
  });
  assert.deepEqual(avisos, []);
});

test("avisos: entrada nueva que no sale en ninguna página, cuando sus hermanas sí salen", () => {
  const avisos = avisosDeVisibilidad({
    cambios: [{ etiqueta: "Noticias «nueva» › Título", archivo: "noticias/nueva.md", antes: undefined, despues: "Concierto de invierno" }],
    textoAntes: "Fiesta del pueblo",
    textoDespues: "Fiesta del pueblo",
    datos: { "noticias/nueva.md": { titulo: "Concierto de invierno", draft: true } },
    hermanas: { "noticias/nueva.md": ["Fiesta del pueblo"] },
    ahora,
  });
  assert.equal(avisos.length, 1);
  assert.match(avisos[0].que, /borrador/);
});

test("avisos: una entrada que se veía y desaparece entera (solo se cambió la fecha o el borrador)", () => {
  const avisos = avisosDeVisibilidad({
    cambios: [{ etiqueta: "Actualités «fiesta» › Date de publication", archivo: "a/fiesta.md", antes: "2026-11-25", despues: "2027-01-15" }],
    textoAntes: "Inicio Ouverture du nouveau site Contacto",
    textoDespues: "Inicio Contacto",
    datos: { "a/fiesta.md": { title: "Ouverture du nouveau site", publishDate: "2027-01-15" } },
    datosAntes: { "a/fiesta.md": { title: "Ouverture du nouveau site", publishDate: "2026-11-25" } },
    ahora,
  });
  assert.equal(avisos.length, 1);
  assert.equal(avisos[0].donde, "Actualités «fiesta»");
  assert.match(avisos[0].que, /desaparece/);
  assert.match(avisos[0].que, /15\/1\/2027/);
});

test("avisosDeVisibilidad: comillas y apóstrofos «bonitos» que pone el generador (“ ” ’) no son un cambio que no se ve", () => {
  // Eleventy y otros cambian "x" por “x” y ' por ’ al generar: el texto sí sale
  const avisos = avisosDeVisibilidad({
    cambios: [{ etiqueta: "Inicio › Lema", archivo: "a.md", antes: "El mejor café de Ajat", despues: "El \"mejor\" café d'Ajat y más" }],
    textoAntes: "Lema: El mejor café de Ajat",
    textoDespues: "Lema: El “mejor” café d’Ajat y más",
    datos: { "a.md": {} },
    ahora: new Date(),
  });
  assert.deepEqual(avisos, []);
});

test("cambiar el orden de una lista no avisa aunque un texto de la obra solo salga al ampliarla", () => {
  const c = (i: number, antes: string, despues: string) => ({ archivo: "d.json", formato: "json", ruta: ["obras", i, "ficha"], etiqueta: `Obras (nº ${i + 1}) › Ficha`, antes, despues }) as any;
  const e = { textoAntes: "Óleo sobre lienzo grande", textoDespues: "Óleo sobre lienzo grande", datos: {}, ahora: new Date() };
  const [a, b] = ["Óleo sobre lienzo grande", "Acuarela pequeña sobre papel"];
  assert.deepEqual(avisosDeVisibilidad({ ...e, cambios: [c(0, a, b), c(1, b, a)] }), []);
  assert.equal(avisosDeVisibilidad({ ...e, textoDespues: "Obras", cambios: [c(0, a, b)] }).length, 1);
});

test("«5 < 6» y «<3» son texto, no etiquetas, aunque la web los ponga tal cual", () => {
  const texto = "Menos de 5 < 6 platos <3 y ya";
  assert.equal(textoVisible(`<p>${texto}</p><p>Fin</p>`), `${texto} Fin`);
  assert.equal(fragmento("Hoy 2 < 3 y <b>mañana</b> 4 > 1"), "Hoy 2 < 3 y mañana 4 1");
});

// webs nuevas, segunda ronda (23-12)
const uno = (antes: string, despues: string, textoAntes: string, textoDespues: string, htmlDespues = "") =>
  avisosDeVisibilidad({ cambios: [{ etiqueta: "Inicio › Texto", archivo: "a.md", antes, despues }], textoAntes, textoDespues, htmlDespues, datos: { "a.md": { texto: despues } }, datosAntes: { "a.md": { texto: antes } }, ahora });

test("un asterisco que se publica tal cual se encuentra", () => {
  assert.deepEqual(uno("Menú del día", "Menú del día* (*laborables)", "Hola Menú del día", "Hola Menú del día* (*laborables)"), []);
});

test("lo que solo va en la descripción de una foto o en el título de la pestaña también está publicado", () => {
  assert.deepEqual(uno("Foto del bar", "Foto de la terraza", "Foto del bar", "Hola", '<img src="a.jpg" alt="Foto de la terraza">'), []);
  assert.deepEqual(uno("Foto del bar", "Pan &amp; «vino» de aquí".replace("&amp;", "&"), "Foto del bar", "Hola", "<title>Pan &amp; «vino» de aquí</title>"), []);
  assert.equal(uno("Foto del bar", "Foto de la terraza", "Foto del bar", "Hola", "<p>otra</p>").length > 0, true);
});

test("si el único texto que se leía se ha reescrito y se ve, la página no ha desaparecido", () => {
  assert.deepEqual(uno("Abrimos todos los días", "Cerramos en agosto por obras", "Hola Abrimos todos los días", "Hola Cerramos en agosto por obras"), []);
});

test("si el texto viejo sigue saliendo, no era de este campo: no se avisa de que falta el nuevo", () => {
  assert.deepEqual(uno("Puertas de madera y aluminio", "Todo para tu casa en un sitio", "Puertas de madera y aluminio", "Puertas de madera y aluminio"), []);
});
