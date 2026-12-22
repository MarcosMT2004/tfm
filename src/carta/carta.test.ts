// Pruebas de «Carta e impresos con QR» (ronda 10, función 2).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { adivinarColumnas, listasDelPanel, paraImprimir } from "./datos.js";
import { htmlDeLaCarta } from "./impreso.js";
import { correccion, qr } from "./qr.js";

const web = () => {
  const d = mkdtempSync(join(tmpdir(), "carta-"));
  mkdirSync(join(d, "datos"));
  writeFileSync(join(d, ".pages.yml"), `media: { input: img, output: img }
content:
  - name: carta
    label: Carta
    type: file
    path: datos/carta.json
    format: json
    fields:
      - { name: titulo, label: Título, type: string }
      - name: secciones
        label: Secciones
        type: object
        list: true
        fields:
          - { name: nombre, label: Nombre, type: string }
          - name: platos
            label: Platos
            type: object
            list: true
            fields:
              - { name: plato, label: Plato, type: string, required: true }
              - { name: precio, label: Precio, type: number }
              - { name: ingredientes, label: Ingredientes, type: text }
              - { name: foto, label: Foto, type: image }
`);
  writeFileSync(join(d, "datos/carta.json"), JSON.stringify({ titulo: "Carta", secciones: [{ nombre: "Fríos", platos: [{ plato: "Gazpacho", precio: 6.5, ingredientes: "Tomate" }, { plato: "", precio: 3 }] }, { nombre: "Postres", platos: [{ plato: "Flan <3", precio: "4 €" }] }] }));
  return d;
};

test("qr: tamaños de la norma, tres esquinas y la corrección de un ejemplo conocido", () => {
  assert.equal(qr("https://a.es").length, 21);
  const m = qr("https://barpepe.es/carta");
  const n = m.length;
  for (const [f, c] of [[0, 0], [0, n - 7], [n - 7, 0]]) assert.deepEqual(m[f + 3].slice(c, c + 7), [true, false, true, true, true, false, true]);
  // «HELLO WORLD» 1-M, el ejemplo de los manuales
  assert.deepEqual(correccion([32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17], 10), [196, 35, 39, 119, 235, 215, 231, 226, 93, 23]);
  assert.throws(() => qr("x".repeat(300)), /demasiado larga/);
});

test("listas: también las que van dentro de otra, con su grupo delante", () => {
  const ls = listasDelPanel(web());
  const l = ls.find((x) => /Platos/.test(x.etiqueta))!;
  assert.equal(l.filas.length, 3);
  const col = adivinarColumnas(l);
  assert.deepEqual(col, { titulo: "plato", precio: "precio", texto: "ingredientes", foto: "foto", grupo: "@grupo" });
  const g = paraImprimir(l, col);
  assert.deepEqual(g.map((x) => [x.nombre, x.filas.map((f) => [f.titulo, f.precio])]), [["Fríos", [["Gazpacho", "6,50 €"]]], ["Postres", [["Flan <3", "4 €"]]]]);
});

test("impreso: escapa lo del cliente, lleva el QR y no pone fotos si no las hay", () => {
  const l = listasDelPanel(web()).find((x) => /Platos/.test(x.etiqueta))!;
  const h = htmlDeLaCarta({ titulo: "Bar Pepe", frase: "Desde 1980", color: "#112233", papel: "A5", grupos: paraImprimir(l, adivinarColumnas(l)), url: "https://barpepe.es/carta", fotos: new Map() });
  assert.match(h, /Flan &lt;3/);
  assert.match(h, /size: A5/);
  assert.match(h, /<svg[^>]+aria-label="Código QR"/);
  assert.match(h, /barpepe\.es\/carta/);
  assert.doesNotMatch(h, /<img/);
});
