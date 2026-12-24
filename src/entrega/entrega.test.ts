// Pruebas de «Entregar una web» (ronda 9, función 3).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { htmlDeLaGuia } from "./guia.js";
import { A_MANO, listaDeEntrega } from "./lista.js";
import type { Examen } from "../examen/puntuar.js";

const examen = (hallazgos: Examen["hallazgos"]): Examen => ({ url: "https://x.es/", fecha: "2026-12-22T10:00:00Z", nota: 90, areas: [], hallazgos, bien: ["Tiene candado (https)"], paginas: 3 });
const repo = { guardianInstalado: true, ramaContenido: true, ramaPrincipal: "contenido" };

test("lista: lo que se olvida sale primero, y lo que solo sabe Marcos queda por marcar", () => {
  const l = listaDeEntrega({ repo, alDia: true, examen: examen([{ id: "noindex", area: "google", peso: "importante", que: "la web le pide a Google que no la enseñe", porque: "p", arreglo: "quitar esa orden", donde: ["/"] }]), hechas: ["formulario"] });
  assert.deepEqual([l[0].estado, l[0].que, l[0].hacer], ["mal", "La web le pide a Google que no la enseñe", "Quitar esa orden"]);
  assert.equal(l.find((x) => x.id === "formulario")!.estado, "bien");
  assert.equal(l.filter((x) => x.estado === "tuya").length, A_MANO.length - 1);
});

test("lista: el panel en la rama que no es se avisa siempre", () => {
  const l = listaDeEntrega({ repo: { ...repo, ramaPrincipal: "main" }, alDia: true, examen: examen([]), hechas: [] });
  assert.match(l[0].que, /panel.*main/i);
  assert.equal(listaDeEntrega({ repo: undefined, alDia: undefined, examen: undefined, hechas: [] })[0].estado, "mal");
});

test("guía: enlaza el panel, enseña los campos con su foto y escapa lo que viene de la web", () => {
  const carpeta = mkdtempSync(join(tmpdir(), "guia-"));
  writeFileSync(join(carpeta, "campo-0.jpg"), "foto");
  const h = htmlDeLaGuia({ nombre: "Bar <Pepe>", panel: "https://app.pagescms.org/github/yo/web/contenido", web: "https://x.es", botones: true, marca: { nombre: "Marcos", color: "#112233" }, contacto: "Escríbeme", carpeta, secciones: [{ seccion: "Carta", campos: [{ etiqueta: "Plato", que: "Texto corto", limite: "como mucho 40 letras", donde: [{ pagina: "carta.html", captura: "campo-0.jpg" }] }, { etiqueta: "Interno", que: "Texto corto", limite: "", donde: [] }] }] });
  assert.match(h, /Bar &lt;Pepe&gt;/);
  assert.match(h, /href="https:\/\/app\.pagescms\.org\/github\/yo\/web\/contenido"/);
  assert.match(h, /data:image\/jpeg;base64,/);
  assert.match(h, /Deshacer mi último cambio/);
  assert.match(h, /como mucho 40 letras/);
  assert.doesNotMatch(htmlDeLaGuia({ nombre: "x", panel: "p", botones: false, marca: {}, carpeta, secciones: [] }), /Deshacer mi último/);
});

test("lista: no pregunta por el formulario si la web no tiene ninguno", () => {
  const con = (formularios: number) => listaDeEntrega({ repo, alDia: true, examen: { ...examen([]), visita: { paginas: [{ formularios }] } } as any, hechas: [] }).some((p) => p.id === "formulario");
  assert.deepEqual([con(0), con(1)], [false, true]);
});

test("lista: si algo de la web no cabe en su panel, se dice: el cliente no podría guardar nada", () => {
  const l = listaDeEntrega({ repo, alDia: true, examen: examen([]), hechas: [], noCaben: ["Portada › La carta: hay 12 y caben 6", "Portada › Lema: tiene 95 letras y caben 90"] });
  assert.match(l[0].que, /2 cosas que no caben en su panel/);
  assert.match(l[0].hacer!, /La carta: hay 12 y caben 6/);
});

test("lista: el correo al cliente se comprueba solo si ya se sabe; si no, queda por mirar", () => {
  const con = (correo?: "sale" | "sin-poner") => listaDeEntrega({ repo, alDia: true, examen: examen([]), hechas: [], correo, instalar: "/x" }).filter((p) => p.id.startsWith("correo")).map((p) => p.estado);
  assert.deepEqual([con("sale"), con("sin-poner"), con()], [["bien"], ["mal"], ["tuya"]]);
});
