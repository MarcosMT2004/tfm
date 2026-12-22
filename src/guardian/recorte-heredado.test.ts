import { test } from "node:test";
import assert from "node:assert/strict";
import { sinRecorteDeAntes } from "./recorte-heredado.js";

const p = (foto: string, pct: number) => ({ tipo: "foto-recortada", firma: `foto-recortada: ${foto}`, detalle: `/img/${foto} · se corta el ${pct} % de la foto · index.html` });

test("si la foto que había en ese hueco ya se recortaba igual, la nueva no se avisa", () => {
  const cambios = [{ antes: "/img/vieja.jpg", despues: "/img/nueva.jpg" }];
  assert.deepEqual(sinRecorteDeAntes([p("nueva.jpg", 60)], [p("vieja.jpg", 60)], cambios), []);
  assert.equal(sinRecorteDeAntes([p("nueva.jpg", 75)], [p("vieja.jpg", 60)], cambios).length, 1, "se recorta más que antes");
  assert.equal(sinRecorteDeAntes([p("nueva.jpg", 60)], [], cambios).length, 1, "la de antes se veía entera");
  assert.equal(sinRecorteDeAntes([p("otra.jpg", 60)], [p("vieja.jpg", 60)], cambios).length, 1, "es otra foto");
});
