// Pruebas de la ampliación 6 (npm test): reglas sacadas de lo que el cliente ya tiene puesto.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { aprender, incumple, valoresDelContenido, topeDeLetras } from "./contenido.js";

function web(): string {
  const dir = mkdtempSync(join(tmpdir(), "contenido-"));
  mkdirSync(join(dir, "obras"));
  writeFileSync(join(dir, ".pages.yml"), `content:
  - name: obras
    label: Obras
    type: collection
    path: obras
    format: json
    fields:
      - { name: titulo, label: Título, type: string }
      - { name: anio, label: Año, type: number }
      - name: fotos
        label: Fotos
        type: object
        list: true
        fields:
          - { name: pie, label: Pie, type: string }
`);
  const obras = [["La senda", 2019, ["Óleo", "Detalle"]], ["Danzante", 2021, ["Acrílico"]], ["Máscara roja", 2024, ["Tinta", "Boceto", "Final"]]] as const;
  obras.forEach(([titulo, anio, pies], i) => writeFileSync(join(dir, `obras/o${i}.json`), JSON.stringify({ titulo, anio, fotos: pies.map((pie) => ({ pie })) })));
  return dir;
}

test("Contenido: junta los valores de un campo de todas las entradas y de todos los elementos de las listas", () => {
  const v = valoresDelContenido(web(), ".pages.yml");
  assert.deepEqual(v.get("0:titulo")!.valores.map((x) => x.valor), ["La senda", "Danzante", "Máscara roja"]);
  assert.equal(v.get("0:fotos.pie")!.valores.length, 6);
  assert.equal(v.get("0:fotos.pie")!.etiqueta, "Obras › Fotos › Pie");
  assert.deepEqual(v.get("0:fotos.pie")!.valores[1].ruta, ["fotos", 1, "pie"]);
});

test("Contenido: aprende el largo, la palabra más larga, el rango y si son enteros (con 3 ejemplos o más)", () => {
  const reglas = aprender({ tipo: "string", valores: ["La senda", "Danzante", "Máscara roja"] });
  assert.deepEqual(reglas.map((r) => [r.tipo, r.min, r.max]), [["largo", 8, 12], ["palabra", 5, 8]]);
  const num = aprender({ tipo: "number", valores: [2019, 2021, 2024] });
  assert.deepEqual(num.map((r) => [r.tipo, r.min, r.max]), [["rango", 2019, 2024], ["entero", undefined, undefined]]);
  assert.deepEqual(aprender({ tipo: "string", valores: ["a", "b"] }), []); // con 2 ejemplos no se aprende nada
});

test("Contenido: avisa si un valor es mucho más largo que lo aprendido (margen y holgura fija), nunca por corto", () => {
  const [largo, palabra] = aprender({ tipo: "string", valores: ["La senda", "Danzante", "Máscara roja"] });
  assert.equal(incumple(largo, "Retrato", 0.5), undefined);
  assert.equal(incumple(largo, "Un título bastante más largo de lo normal", 0.5), "mide 41 letras y los demás, entre 8 y 12");
  assert.equal(incumple(largo, "Un título algo más largo", 0), undefined); // 24 letras: menos de 12 + 15 de holgura
  assert.equal(incumple(largo, "Un título bastante más largo", 0), undefined); // 28 letras caben en cualquier sitio
  assert.equal(incumple(largo, "Un título bastante más largo ya", 0), "mide 31 letras y los demás, entre 8 y 12");
  assert.equal(incumple(largo, "Sol", 0.5), undefined); // por corto no se avisa
  assert.equal(incumple(palabra, "Superextraordinario", 0.5), "tiene una palabra de 19 letras y en los demás la más larga tiene 8");
  const [rango, entero] = aprender({ tipo: "number", valores: [2019, 2021, 2024] });
  assert.equal(incumple(rango, 20240, 0.5), "vale 20240 y los demás, entre 2019 y 2024");
  assert.equal(incumple(rango, 2026, 0.5), undefined);
  assert.equal(incumple(entero, 2021.5, 0.5), "tiene decimales y los demás son números enteros");
});

test("Guardián: avisa sin frenar de un título mucho más largo que los de las demás obras", async () => {
  const { cpSync } = await import("node:fs");
  const { diferencias } = await import("../guardian/cambios.js");
  const { avisosDelContenido } = await import("./contenido.js");
  const antes = web();
  const despues = mkdtempSync(join(tmpdir(), "contenido-despues-"));
  cpSync(antes, despues, { recursive: true });
  writeFileSync(join(despues, "obras/o1.json"), JSON.stringify({ titulo: "Danzante en la plaza mayor del pueblo, una tarde de fiestas de agosto", anio: 2021, fotos: [{ pie: "Acrílico" }] }));
  const avisos = avisosDelContenido(antes, despues, diferencias(antes, despues, ".pages.yml"), ".pages.yml");
  assert.equal(avisos.length, 1);
  assert.equal(avisos[0].grave, false);
  assert.match(avisos[0].que, /mide 69 letras y los demás, entre 8 y 12/);
});

test("Guardián: el aviso de «raro» no se repite si ese campo ya tiene otro aviso", async () => {
  const { sinRarosRepetidos } = await import("./contenido.js");
  const grave = { grave: true, donde: "Orden", que: "tiene que ser un número entero", hacer: "quita los decimales" };
  const raro = { grave: false, donde: "Orden", que: "es raro: tiene decimales y los demás son números enteros (en 5 sitios de la web)", hacer: "mira" };
  const otro = { ...raro, donde: "Título" };
  assert.deepEqual(sinRarosRepetidos([raro, grave, otro]), [grave, otro]);
});

test("valoresDelContenido: también los valores de un archivo que es una lista entera (las noticias de Tierra Llana)", () => {
  const d = mkdtempSync(join(tmpdir(), "contenido-"));
  mkdirSync(join(d, "datos"));
  writeFileSync(join(d, "datos/noticias.json"), JSON.stringify([{ titulo: "Uno" }, { titulo: "Dos" }]));
  writeFileSync(join(d, ".pages.yml"), "content:\n  - name: noticias\n    type: file\n    path: datos/noticias.json\n    list: true\n    fields:\n      - { name: titulo, type: string }\n");
  const v = valoresDelContenido(d, ".pages.yml").get("0:titulo");
  assert.deepEqual(v?.valores.map((x) => [x.ruta, x.valor]), [[[0, "titulo"], "Uno"], [[1, "titulo"], "Dos"]]);
});

test("un párrafo algo más largo que los demás no es raro: solo ocupa alguna línea más (webs nuevas del 22-12)", () => {
  const parrafo = { tipo: "largo", min: 103, max: 117, ejemplos: 3 } as any;
  assert.equal(incumple(parrafo, "a ".repeat(89)), undefined); // 178 letras
  assert.equal(incumple(parrafo, "ab".repeat(140)), "mide 280 letras y los demás, entre 103 y 117");
});

test("topeDeLetras: un título puede crecer la mitad; una descripción de una frase, el doble (webs nuevas, 23-12)", () => {
  assert.equal(topeDeLetras(60), 90);
  assert.equal(topeDeLetras(94), 188);
  assert.equal(topeDeLetras(10), 25);
});
