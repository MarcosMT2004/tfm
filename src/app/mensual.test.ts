// Pruebas de la idea 5 (npm test): informe mensual para el cliente.
import { test } from "node:test";
import assert from "node:assert/strict";
import { informeMensual } from "./mensual.js";
import type { Paso } from "./github.js";

const paso = (fecha: string, estado: Paso["estado"], extra: Partial<Paso> = {}): Paso => ({ id: 1, url: "u", fecha, rama: "contenido", titulo: "Update datos/inicio.json (via Pages CMS)", autor: "cliente", estado, ...extra });

test("informeMensual: cuenta los cambios del mes, los frenados y por qué, en palabras normales", () => {
  const pasos = [
    paso("2026-12-03T10:00:00Z", "publicado"),
    paso("2026-12-05T10:00:00Z", "publicado-con-avisos", { resultado: { avisos: [{ grave: false, donde: "Foto subida «casa.jpg»", que: "lleva dentro la ubicación GPS", hacer: "" }] } as any }),
    paso("2026-12-09T10:00:00Z", "frenado", { resultado: { avisos: [{ grave: true, donde: "Pintura › Título", que: "se sale de la pantalla en el móvil", hacer: "" }] } as any }),
    paso("2026-11-28T10:00:00Z", "publicado"), // otro mes
    paso("2026-12-10T10:00:00Z", "sincronizado", { rama: "main" }), // cambio de Marcos, no del cliente
  ];
  const t = informeMensual("Víctor Corts", "2026-12", pasos);
  assert.match(t, /# Tu web en diciembre de 2026/);
  assert.match(t, /\*\*3\*\* cambios/);
  assert.match(t, /2 se publicaron/);
  assert.match(t, /1 se frenó/);
  assert.match(t, /Pintura › Título: se sale de la pantalla en el móvil/);
  assert.match(t, /ubicación GPS/);
  assert.doesNotMatch(t, /noviembre/);
});

test("informeMensual: un mes sin cambios también se dice", () => {
  assert.match(informeMensual("Ajat", "2026-10", []), /No has hecho cambios este mes/);
});
