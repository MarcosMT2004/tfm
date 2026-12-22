// Pruebas de «cambios que se saltan el Guardián» en la app (ronda 8, función 1).
import { test } from "node:test";
import assert from "node:assert/strict";
import { avisoDirectos, esDirecto } from "./directos.js";

const paso = (fecha: string, revisado: boolean) => ({ fecha, rama: "main", titulo: "Update datos/inicio.json (via Pages CMS)", directo: { revisado } }) as any;
const ahora = new Date("2026-12-22T10:00:00Z");
const web = { repo: "yo/web" };

test("esDirecto: lo que guarda el panel en main; ni lo de contenido, ni lo de Marcos, ni deshacer un cambio", () => {
  assert.equal(esDirecto("main", "Update a.json (via Pages CMS)"), true);
  assert.equal(esDirecto("contenido", "Update a.json (via Pages CMS)"), false);
  assert.equal(esDirecto("main", "Arreglo del menú"), false);
  assert.equal(esDirecto("main", 'Revert "Update a.json (via Pages CMS)"'), false);
});

test("avisoDirectos: publicados sin revisar y el Guardián de la web aún no los mira: es un fallo de verdad", () => {
  const a = avisoDirectos([paso("2026-12-16T16:02:00Z", false), paso("2026-12-16T16:00:00Z", false)], "jobs:\n  sincronizar:\n", web, ahora)!;
  assert.equal(a.urgencia, 1);
  assert.match(a.que, /2 cambios .* sin revisar/);
  assert.match(a.hacer, /Actualiza el Guardián/);
  assert.equal(a.arreglo, "guardian"); // la app pone el botón que lo arregla
});

test("avisoDirectos: con el Guardián nuevo, los revisa él; solo queda cambiar la rama del panel", () => {
  const nuevo = "jobs:\n  directos:\n";
  const a = avisoDirectos([paso("2026-12-20T16:00:00Z", true)], nuevo, web, ahora)!;
  assert.equal(a.urgencia, 3);
  assert.equal(a.enlace, "https://app.pagescms.org/github/yo/web/contenido");
  assert.equal(avisoDirectos([paso("2026-11-01T16:00:00Z", true)], nuevo, web, ahora), undefined); // de hace más de un mes
  assert.equal(avisoDirectos([], nuevo, web, ahora), undefined);
});
