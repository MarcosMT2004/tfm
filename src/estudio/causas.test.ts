// Pruebas de la segunda parte de la ampliación 1: repetir en copia los cambios que rompieron webs reales. npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { veredicto } from "./causas.js";

const bien = { ok: true, segundos: 10, final: "" };
const mal = { ok: false, segundos: 10, final: "Error" };

test("reproducción: generaba antes y no después → el cambio la rompe (se reproduce)", () => {
  assert.equal(veredicto(bien, mal), "se-reproduce");
});

test("reproducción: genera antes y después → en la copia no se rompe (fallo de la plataforma o de fuera)", () => {
  assert.equal(veredicto(bien, bien), "no-se-reproduce");
});

test("reproducción: si ya no genera ANTES del cambio, la copia no sirve para juzgarlo", () => {
  assert.equal(veredicto(mal, mal), "sin-entorno");
  assert.equal(veredicto(mal, bien), "sin-entorno");
});

test("reproducción: si se acaba el tiempo no se sabe", () => {
  assert.equal(veredicto(bien, { ...mal, agotado: true }), "sin-entorno");
});

import { origenDelFallo } from "./causas.js";

test("origen: dos publicaciones a la vez en GitHub Pages (el cliente guardó dos veces seguidas) no es culpa del contenido", () => {
  const a = ["HttpError: Deployment request failed for 9f40 due to in progress deployment. Please cancel be43 first or wait for it to complete."];
  assert.equal(origenDelFallo({ anotaciones: a }), "a-la-vez");
  assert.equal(origenDelFallo({ anotaciones: ['Error: Multiple artifacts named "github-pages" were unexpectedly found for this workflow run.'] }), "a-la-vez");
  assert.equal(origenDelFallo({ anotaciones: ["APIError: Too many deployments created per hour"] }), "a-la-vez");
});

test("origen: publicación cancelada a mano en Vercel", () => {
  assert.equal(origenDelFallo({ estados: ["Canceled from the Vercel Dashboard"] }), "cancelado");
});

test("origen: se acabó el tiempo o se cortó el proceso", () => {
  assert.equal(origenDelFallo({ anotaciones: ["Timeout reached, aborting!"] }), "tiempo");
  // 143 no es siempre tiempo: Eleventy se corta solo con 143 cuando falla al generar (caso real)
  assert.equal(origenDelFallo({ anotaciones: ["Process completed with exit code 143."], registro: "BUILD FAILED - Terminating immediately" }), "generar");
});

test("origen: la plataforma no estaba disponible o faltaba una clave del programador", () => {
  assert.equal(origenDelFallo({ anotaciones: ["Failed to save cache entry … Error: <h2>Our services aren't available right now</h2>"] }), "plataforma");
  assert.equal(origenDelFallo({ anotaciones: ['Error: No artifacts named "github-pages" were found for this workflow run.'] }), "plataforma");
  assert.equal(origenDelFallo({ anotaciones: ["CLOUDFLARE_PAGES_DEPLOY_HOOK is not set. Add it under GitHub repo Settings"] }), "configuracion");
  assert.equal(origenDelFallo({ anotaciones: ["could not read Username for 'https://github.com': terminal prompts disabled"] }), "configuracion");
});

test("origen: un error al generar (salida 1 sin más) hay que mirarlo con el registro o repitiéndolo", () => {
  assert.equal(origenDelFallo({ anotaciones: ["Node.js 20 is deprecated.", "Process completed with exit code 1."] }), "generar");
  assert.equal(origenDelFallo({}), "generar");
});
