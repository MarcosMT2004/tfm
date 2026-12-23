// Pruebas de las reglas que se descartan: una regla que ya no cumple lo publicado, o que frena un cambio normal,
// hace más daño que el fallo que evita (webs nuevas, 23-12: las reglas frenaban 25 de 133 cambios normales).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { formatoSinPalabrasLargas, Regla, sinLasQueYaSeIncumplen } from "./reglas.js";

const regla = (nombre: string, clave: Regla["clave"], valor: any): Regla => ({ campo: `portada.${nombre}`, defRuta: { entrada: 0, nombres: [nombre] }, clave, valor, porque: "se rompe", origen: "prueba" });

test("una regla que lo publicado ya incumple no se propone: el cliente no podría guardar ni sin tocar ese campo", () => {
  const d = mkdtempSync(join(tmpdir(), "incumple-"));
  writeFileSync(join(d, ".pages.yml"), "content:\n  - name: portada\n    type: file\n    path: portada.json\n    fields:\n      - { name: texto, type: text }\n      - { name: titulo, type: string }\n");
  writeFileSync(join(d, "portada.json"), JSON.stringify({ texto: "Lee <b>esto</b>", titulo: "Hola" }));
  const r = sinLasQueYaSeIncumplen([regla("texto", "pattern", "^[^<>]*$"), regla("titulo", "pattern", "^[^<>]*$"), regla("titulo", "maxlength", 3), regla("titulo", "maxlength", 9)], d, ".pages.yml");
  assert.deepEqual(r.reglas.map((x) => `${x.campo} ${x.valor}`), ["portada.titulo ^[^<>]*$", "portada.titulo 9"]);
  assert.equal(r.notas.length, 2);
  // lo que exige el código de la web se propone siempre: sin eso no se publica
  assert.equal(sinLasQueYaSeIncumplen([{ ...regla("titulo", "maxlength", 3), origen: "esquema de la web" }], d, ".pages.yml").reglas.length, 1);
});

test("palabras largas: en un texto con formato, la dirección de un enlace no cuenta (no se ve en la página)", () => {
  const con = new RegExp(formatoSinPalabrasLargas(20, true)), sin = new RegExp(formatoSinPalabrasLargas(20, false));
  const enlace = "Mira [Más en Wikipedia](https://es.wikipedia.org/wiki/Madrid) y vuelve";
  assert.equal(con.test(enlace), true);
  assert.equal(sin.test(enlace), false);
  assert.equal(con.test("Mira https://es.wikipedia.org/wiki/Madrid"), false);
  assert.equal(con.test("Una palabra\nnormal"), true);
  assert.equal(con.test("supercalifragilisticoespialidoso"), false);
});
