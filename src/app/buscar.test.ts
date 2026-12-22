// Pruebas de «buscar y cambiar en todas las webs» (ronda 8, función 5).
import { test } from "node:test";
import assert from "node:assert/strict";
import { buscarEnTextos, cambiarTexto, conSuForma, defDe, porQueNoCabe, trozos } from "./buscar.js";

const textos = [
  { archivo: "a.json", formato: "json" as const, ruta: ["pie"], etiqueta: "Portada › Pie", valor: "© 2025 Panadería Luna. Horario 2025" },
  { archivo: "a.json", formato: "json" as const, ruta: ["lema"], etiqueta: "Portada › Lema", valor: "Pan de leña" },
];

test("buscarEnTextos: sin fijarse en tildes ni mayúsculas, y cuenta cada vez que sale", () => {
  assert.deepEqual(buscarEnTextos(textos, "PANADERIA").map((r) => [r.etiqueta, r.veces]), [["Portada › Pie", 1]]);
  assert.equal(buscarEnTextos(textos, "2025")[0].veces, 2);
  assert.deepEqual(buscarEnTextos(textos, "  "), []);
  assert.deepEqual(buscarEnTextos(textos, "luna ("), []);
});

test("cambiarTexto: cambia todas las veces, tal cual se escribe lo nuevo", () => {
  assert.equal(cambiarTexto(textos[0].valor, "2025", "2026"), "© 2026 Panadería Luna. Horario 2026");
  assert.equal(cambiarTexto("Panadería luna", "panaderia LUNA", "Horno $& Sol"), "Horno $& Sol");
  assert.equal(cambiarTexto("Cafe\u0301 solo", "café", "Té"), "Té solo"); // la tilde guardada como letra aparte
});

test("trozos: cada sitio donde sale, con un poco de lo de alrededor y cómo queda", () => {
  const largo = `${"a ".repeat(60)}teléfono 600${" b".repeat(60)}600`;
  const t = trozos(largo, "600", "700");
  assert.deepEqual(t.map((x) => [x.encontrado, x.nuevo]), [["600", "700"], ["600", "700"]]);
  assert.ok(t[0].antes.startsWith("…") && t[0].antes.length < 50 && t[0].despues.endsWith("…"));
  assert.equal(t[1].despues, "");
});

test("conSuForma: un rótulo en mayúsculas sigue en mayúsculas, y el principio de una frase, con la suya", () => {
  assert.equal(conSuForma("CAFÉ", "café", "té"), "TÉ");
  assert.equal(conSuForma("Café", "café", "té"), "Té");
  assert.equal(conSuForma("Café", "Café", "té"), "té"); // escrito igual: se hace caso a lo nuevo
  assert.equal(conSuForma("2025", "2025", "dos mil"), "dos mil");
  assert.equal(cambiarTexto("CAFÉ y café", "café", "té"), "TÉ y té");
});

test("solo palabras enteras: «ana» no sale en «mañana»", () => {
  const ana = [{ ...textos[0], valor: "Mañana, Ana y Ana2 van" }];
  assert.equal(buscarEnTextos(ana, "ana")[0].veces, 3);
  assert.equal(buscarEnTextos(ana, "ana", true)[0].veces, 1);
  assert.equal(cambiarTexto(ana[0].valor, "ana", "eva", true), "Mañana, Eva y Ana2 van");
});

test("defDe y porQueNoCabe: el límite que tiene ese texto en el panel", () => {
  const campos = [{ name: "platos", type: "object", list: true, fields: [{ name: "nombre", type: "string", options: { maxlength: 10 } }, { name: "horas", type: "string", list: true }] }, { name: "ref", type: "string", pattern: { regex: "^\\d+$", message: "Solo cifras" } }] as any[];
  assert.equal(defDe(campos, ["platos", 3, "nombre"])?.options?.maxlength, 10);
  assert.equal(defDe(campos, ["platos", 3, "horas", 1])?.name, "horas");
  assert.equal(defDe(campos, ["otro"]), undefined);
  assert.equal(porQueNoCabe("diez letra", defDe(campos, ["platos", 0, "nombre"])), undefined);
  assert.equal(porQueNoCabe("once letras", defDe(campos, ["platos", 0, "nombre"])), "quedaría en 11 letras y caben 10");
  assert.equal(porQueNoCabe("12a", defDe(campos, ["ref"])), "no cumple la regla del panel: solo cifras");
  assert.equal(porQueNoCabe("lo que sea", undefined), undefined);
});
