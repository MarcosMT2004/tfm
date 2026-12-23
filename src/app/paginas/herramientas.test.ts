// Pruebas de las pantallas de «Herramientas» (ronda 8). Lo que hace cada una tiene sus pruebas aparte.
import { test } from "node:test";
import assert from "node:assert/strict";
import { archivoExamen } from "./examinar.js";
import { estadoDelAviso } from "./aviso.js";
import { fotoAligerada } from "./fotos.js";
import { hostDe } from "./comun.js";
import { ponerValor } from "../corregir.js";
import { portadaHerramientas } from "./herramientas.js";

test("estadoDelAviso: antes, durante (con los dos días contados) y después", () => {
  const a = { texto: "Cerrado", desde: "2026-08-01", hasta: "2026-08-15" };
  assert.match(estadoDelAviso(a, "2026-07-31").que, /Saldrá solo el 1 ago/);
  assert.match(estadoDelAviso(a, "2026-08-01").que, /Se está viendo, hasta el 15 ago/);
  assert.match(estadoDelAviso(a, "2026-08-15").que, /Se está viendo/);
  assert.match(estadoDelAviso(a, "2026-08-16").que, /Se quitó solo/);
  assert.match(estadoDelAviso({ texto: "Obras" }, "2026-08-16").que, /sin fecha de fin/);
  assert.match(estadoDelAviso({ texto: "  " }, "2026-08-16").que, /ningún aviso/);
});

test("hostDe: solo direcciones de internet, nunca archivos ni este ordenador", () => {
  assert.equal(hostDe("www.ejemplo.es/contacto"), "ejemplo.es");
  assert.equal(hostDe("http://bar-pepe.com"), "bar-pepe.com");
  for (const mala of ["", "hola", "file:///etc/passwd", "javascript:alert(1)", "http://localhost:4321", "http://127.0.0.1", "http://[::1]/", "--url"]) assert.equal(hostDe(mala), undefined, mala);
});

test("ponerValor: cambia un texto dentro de una lista sin tocar lo demás", () => {
  const d = { lema: "a", servicios: [{ n: "uno" }, { n: "dos", dias: ["L", "M"] }] };
  ponerValor(d, ["servicios", 1, "dias", 0], "J");
  assert.deepEqual(d, { lema: "a", servicios: [{ n: "uno" }, { n: "dos", dias: ["J", "M"] }] });
});

test("no se puede pedir un archivo cualquiera del ordenador", () => {
  assert.equal(archivoExamen("..", "examen.pdf"), undefined);
  assert.equal(archivoExamen("../../datos", "examen.pdf"), undefined);
  assert.equal(fotoAligerada("no-existe", "antes", 0), undefined);
});

test("la portada enlaza las cinco herramientas y se marca en el menú", () => {
  const h = portadaHerramientas();
  for (const r of ["aviso", "excel", "buscar", "examen", "fotos"]) assert.match(h, new RegExp(`href="/herramientas/${r}"`));
  assert.match(h, /href="\/herramientas" aria-current="page"/);
});
