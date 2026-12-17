// Pruebas de la mejora 9 de la ronda 6 (2026-12-16): el semáforo en el móvil.
import { test } from "node:test";
import assert from "node:assert/strict";
import { estadoDelUltimoCambio, resumenMovil } from "./movil.js";

test("estadoDelUltimoCambio: el último cambio del cliente manda (frenado, esperando o publicado)", () => {
  assert.deepEqual(estadoDelUltimoCambio([]), { tono: "bien", frase: "Guardián activo, sin cambios del cliente todavía" });
  assert.equal(estadoDelUltimoCambio([{ rama: "main", estado: "sincronizado", fecha: "" }, { rama: "contenido", estado: "frenado", fecha: "2027-01-02T10:00:00Z" }]).tono, "mal");
  assert.match(estadoDelUltimoCambio([{ rama: "contenido", estado: "esperando", fecha: "2027-01-02T10:00:00Z" }]).frase, /espera tu visto bueno/);
  assert.equal(estadoDelUltimoCambio([{ rama: "contenido", estado: "en-curso", fecha: "" }, { rama: "contenido", estado: "publicado", fecha: "2027-01-02T10:00:00Z" }]).tono, "bien");
});

test("resumenMovil: una línea por web con su luz; lo que falla, arriba; con la fecha y el enlace a la vigilancia", () => {
  const md = resumenMovil(
    [
      { nombre: "Víctor Corts", luz: "verde", porque: "Guardián activo · la web publicada funciona" },
      { nombre: "Tierra Llana", luz: "rojo", porque: "La web publicada: la portada no responde" },
    ],
    new Date("2027-01-20T06:05:00Z"),
    "https://github.com/x/tfm/actions/runs/1",
  );
  assert.match(md, /^## 🔴 1 de 2 webs tienen algo mal/m);
  assert.ok(md.indexOf("Tierra Llana") < md.indexOf("Víctor Corts"));
  assert.match(md, /- 🟢 \*\*Víctor Corts\*\*: Guardián activo/);
  assert.match(md, /20\/01\/2027/);
  assert.match(md, /actions\/runs\/1/);
});
