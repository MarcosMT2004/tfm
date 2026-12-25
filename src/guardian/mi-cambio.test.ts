// Pruebas del Guardián al revés automático (npm test): cuando Marcos cambia el código de una web, ¿rompe
// el panel o una página antes de publicarlo? Se prueba la parte que decide, sin generar webs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { archivosDeCodigo, camposQueYaNoSeVen, limitesQueNoCaben, mensajeDeCodigo, ocultosNuevos, paginasQueDesaparecen, reglasDelPanel, revisarPanel } from "./mi-cambio.js";
import { leerPanel } from "../cliente-torpe/panel.js";

/** Una web mínima en una carpeta temporal: panel + datos. */
function web(panel: string, archivos: Record<string, string>): string {
  const d = mkdtempSync(join(tmpdir(), "mi-cambio-"));
  writeFileSync(join(d, ".pages.yml"), panel);
  for (const [f, t] of Object.entries(archivos)) {
    mkdirSync(join(d, f, ".."), { recursive: true });
    writeFileSync(join(d, f), t);
  }
  return d;
}

const PANEL = `content:
  - name: inicio
    label: Portada
    type: file
    path: datos/inicio.json
    fields:
      - { name: titulo, label: Título, type: string, options: { maxlength: 40 }, pattern: "^(?![\\\\s\\\\S]*\\\\S{25})[\\\\s\\\\S]*$" }
      - { name: lema, label: Lema, type: string, pattern: "^[^<>]*$" }
      - name: obras
        label: Obras
        type: object
        list: { max: 6 }
        fields:
          - { name: nombre, label: Nombre, type: string }
`;

test("archivosDeCodigo: separa lo que cambia Marcos (código) de lo que edita el cliente (datos y fotos)", () => {
  const cambiados = ["css/estilo.css", "datos/inicio.json", "img/subidas/a.jpg", "build/build.py", ".pages.yml"];
  assert.deepEqual(archivosDeCodigo(cambiados, ["datos/inicio.json"], ["img/subidas"]), ["css/estilo.css", "build/build.py", ".pages.yml"]);
});

test("revisarPanel: un panel que apunta a un archivo que ya no existe es grave (el cliente vería un error)", () => {
  const d = web(PANEL, {}); // falta datos/inicio.json
  const avisos = revisarPanel(d, ".pages.yml");
  assert.equal(avisos.length, 1);
  assert.equal(avisos[0].grave, true);
  assert.match(avisos[0].que, /datos\/inicio\.json/);
  assert.match(avisos[0].donde, /Portada/);
});

test("revisarPanel: un panel que no se puede leer (YAML mal escrito) es grave", () => {
  const d = web("content:\n  - name: inicio\n   label: mal sangrado\n", {});
  const avisos = revisarPanel(d, ".pages.yml");
  assert.equal(avisos[0].grave, true);
  assert.match(avisos[0].que, /no se puede leer/);
});

test("revisarPanel: un panel bien no da avisos", () => {
  assert.deepEqual(revisarPanel(web(PANEL, { "datos/inicio.json": '{"titulo":"Hola","lema":"x","obras":[]}' }), ".pages.yml"), []);
});

test("ocultosNuevos: un dato nuevo que el panel no describe se borraría al guardar el cliente (salvo con merge)", () => {
  const antes = [{ seccion: "Portada", clave: "viejo", archivos: ["datos/inicio.json"] }];
  const despues = [...antes, { seccion: "Portada", clave: "subtitulo", archivos: ["datos/inicio.json"] }];
  const a = ocultosNuevos(antes, despues, false);
  assert.equal(a.length, 1);
  assert.equal(a[0].grave, true);
  assert.match(a[0].que, /subtitulo/);
  assert.match(a[0].que, /borrará/);
  assert.deepEqual(ocultosNuevos(antes, despues, true), []); // con merge: true, Pages CMS lo conserva
});

test("camposQueYaNoSeVen: un campo que salía en la web y con el código nuevo ya no sale", () => {
  const campos = [
    { etiqueta: "Portada › Título", textos: ["Obra en sala"] },
    { etiqueta: "Portada › Lema", textos: ["Pintura y fotografía"] },
    { etiqueta: "Portada › Nota oculta", textos: ["no sale nunca"] }, // tampoco salía antes: no es culpa del cambio
  ];
  const antes = "Inicio Obra en sala Pintura y fotografía";
  const despues = "Inicio Pintura y fotografía";
  assert.deepEqual(camposQueYaNoSeVen(campos, antes, despues), ["Portada › Título"]);
});

test("paginasQueDesaparecen: páginas que había y ya no (enlaces compartidos que darían error)", () => {
  assert.deepEqual(paginasQueDesaparecen(["index.html", "pintura.html", "aviso-legal.html"], ["index.html", "pintura.html"]), ["aviso-legal.html"]);
});

test("reglasDelPanel: saca los límites que ya tiene el panel, para volver a medirlos con el código nuevo", () => {
  const d = web(PANEL, { "datos/inicio.json": '{"titulo":"Hola","lema":"x","obras":[{"nombre":"a"}]}' });
  const reglas = reglasDelPanel(leerPanel(d, ".pages.yml"));
  const resumen = reglas.map((r) => `${r.campo} ${r.clave}`);
  assert.deepEqual(resumen.sort(), ["inicio.lema pattern", "inicio.obras list.max", "inicio.titulo maxlength", "inicio.titulo pattern"].sort());
  assert.equal(reglas.find((r) => r.clave === "maxlength")!.valor, 40);
  assert.equal(reglas.find((r) => r.clave === "list.max")!.valor, 6);
});

test("mensajeDeCodigo: si hay algo grave no se publica, y se dice en sencillo qué y dónde", () => {
  const m = mensajeDeCodigo({
    web: "Víctor Corts",
    archivosCodigo: ["css/estilo.css"],
    avisos: [{ grave: true, donde: "Portada › Título", que: "lo que escribe el cliente aquí ya no sale en la web", hacer: "revisa la plantilla" }],
    limites: [{ campo: "Portada › Título", frase: "baja de 24 a 18 letras seguidas" }],
  });
  assert.equal(m.bloquea, true);
  assert.match(m.texto, /^# ⛔ Tu cambio de código en Víctor Corts no se ha publicado/);
  assert.match(m.texto, /Portada › Título/);
  assert.match(m.texto, /css\/estilo\.css/);
  assert.match(m.texto, /baja de 24 a 18/);
});

test("mensajeDeCodigo: sin avisos, se puede publicar", () => {
  const m = mensajeDeCodigo({ web: "Ajat", archivosCodigo: ["css/a.css"], avisos: [], limites: [] });
  assert.equal(m.bloquea, false);
  assert.match(m.texto, /^# ✅/);
});

test("mensajeDeCodigo: si solo cambia contenido, no es un cambio de código", () => {
  const m = mensajeDeCodigo({ web: "Ajat", archivosCodigo: [], avisos: [], limites: [] });
  assert.equal(m.bloquea, false);
  assert.match(m.texto, /no hay cambios de código/i);
});

// 2026-12-16, PR de guardian-prueba: añadir mi-cambio.yml contaba como cambio de la web y la generaba entera.
test("archivosDeCodigo: los flujos de GitHub (.github/) no son código de la web", () => {
  assert.deepEqual(archivosDeCodigo([".github/workflows/mi-cambio.yml", "css/estilo.css"], [], []), ["css/estilo.css"]);
});

test("limitesQueNoCaben: el código baja un límite por debajo de lo que ya hay escrito y el cliente no podría guardar", () => {
  const web = (max: number, letras = 20) => {
    const d = mkdtempSync(join(tmpdir(), "cabe-"));
    writeFileSync(join(d, ".pages.yml"), `content:\n  - name: carta\n    label: Carta\n    type: file\n    path: carta.json\n    fields:\n      - { name: nombre, label: Nombre, type: string, options: { maxlength: ${letras} } }\n      - { name: platos, label: Platos, type: string, list: { max: ${max} } }\n`);
    writeFileSync(join(d, "carta.json"), JSON.stringify({ nombre: "Casa Paca, la de siempre", platos: ["Sopa", "Pan", "Flan"] }));
    return d;
  };
  const avisos = limitesQueNoCaben(web(6), web(2), ".pages.yml"); // el nombre ya no cabía antes: no lo trae este cambio
  assert.equal(avisos.length, 1);
  assert.ok(avisos[0].grave);
  assert.match(avisos[0].que, /Platos: hay 3 y caben 2.*no podrá guardar/);
  assert.deepEqual(limitesQueNoCaben(web(2), web(6), ".pages.yml"), []);
});

test("limitesQueNoCaben: en una colección dice qué entrada no cabe, y una que ya no cabía no tapa a las demás", () => {
  const con = (max: number) => web(`content:\n  - name: blog\n    label: Blog\n    type: collection\n    path: blog\n    format: json\n    fields:\n      - { name: titulo, label: Título, type: string, options: { maxlength: ${max} } }\n`,
    Object.fromEntries([["vieja", 30], ...Array.from({ length: 8 }, (_, i) => [`n${i}`, 10] as const)].map(([n, l]) => [`blog/${n}.json`, JSON.stringify({ titulo: "a".repeat(Number(l)) })])));
  const avisos = limitesQueNoCaben(con(20), con(5), ".pages.yml");
  assert.match(avisos[0].que, /^Blog › n0 › Título: tiene 10 letras y caben 5/);
  assert.equal(avisos.length, 5, "cinco bastan para entenderlo");
  assert.match(avisos[4].que, /y 3 más/);
});
