// Ronda 25 (23-12-2026): con 30 webs la app hacía 420 preguntas a la vez a GitHub (que corta a partir de 100) y unas
// 4.800 a la hora con la pantalla abierta (el tope es 5.000).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { AddressInfo } from "node:net";
import type { EstadoWeb } from "./estado.js";

let vivas = 0, mas = 0, enteras = 0, version = "1", corte = false;
const s = createServer((q, r) => {
  mas = Math.max(mas, ++vivas);
  setTimeout(() => {
    vivas--;
    if (corte) return void r.writeHead(403, { "retry-after": "120" }).end("{}");
    if (q.headers["if-none-match"] === `"${version}"`) return void r.writeHead(304).end();
    enteras++;
    r.writeHead(200, { "Content-Type": "application/json", ETag: `"${version}"` }).end(JSON.stringify({ version }));
  }, 5);
}).listen(0, "127.0.0.1");
await new Promise((ok) => s.once("listening", ok));
s.unref();
process.env.GITHUB_API = `http://127.0.0.1:${(s.address() as AddressInfo).port}`;
process.env.GITHUB_TOKEN = "ghp_dementira";
process.env.GUARDIAN_CACHE_DISCO = join(mkdtempSync(join(tmpdir(), "muchas-")), "memoria.json");
const { pedirConCache, vaciarCache } = await import("./github.js");
const { explicarErrorGitHub, fraseDeLaWeb } = await import("./estado.js");
const { resumenDelDia } = await import("./paginas/webs.js");

test("nunca se hacen más de 30 preguntas a la vez, y se contestan todas", async () => {
  const todas = await Promise.all(Array.from({ length: 200 }, (_, i) => pedirConCache(`/r/${i}`)));
  assert.equal(todas.length, 200);
  assert.ok(mas <= 30, `hubo ${mas} a la vez`);
});

test("si nada ha cambiado, GitHub contesta «igual que antes» y esa pregunta no gasta del tope", async () => {
  await pedirConCache("/igual");
  enteras = 0;
  vaciarCache(); // el botón «Actualizar»
  assert.deepEqual(await pedirConCache("/igual"), { version: "1" });
  assert.equal(enteras, 0);
  version = "2";
  vaciarCache();
  assert.deepEqual(await pedirConCache("/igual"), { version: "2" }, "si ha cambiado, llega lo nuevo");
});

test("si GitHub pide esperar, se dice hasta cuándo", async () => {
  corte = true;
  const e = await pedirConCache("/esperar").catch((x) => x);
  assert.match(explicarErrorGitHub(e, ""), /vuelve a las \d\d:\d\d/);
});

test("mientras GitHub pide esperar no se le pregunta más: insistir puede acabar en un bloqueo", async () => {
  mas = 0;
  await assert.rejects(pedirConCache("/otra-mas"));
  assert.equal(mas, 0);
});

const e = (i: number, estado: string) => ({ web: { id: `w${i}`, nombre: `Web ${i}`, tipo: "cliente", repo: `yo/w${i}` }, repo: { guardianInstalado: true, ramaContenido: true, ramaPrincipal: "contenido", url: "" }, reglas: 0, instalar: false, pasos: [{ id: i, rama: "contenido", estado, titulo: "Update a.json (via Pages CMS)", fecha: new Date().toISOString(), url: "", autor: "" }] }) as unknown as EstadoWeb;

test("con muchas webs, lo urgente de «Mis webs» son tres filas y un enlace: las tarjetas no se van al fondo", () => {
  for (const estado of ["error", "frenado"]) {
    const t = String(resumenDelDia(Array.from({ length: 10 }, (_, i) => e(i, estado))));
    assert.equal(t.match(/Ver el cambio/g)!.length, 3, estado);
    assert.match(t, /href="\/pendiente"[^>]*>Ver las 10/, estado);
  }
  assert.doesNotMatch(String(resumenDelDia([e(1, "frenado")])), /Ver las/);
});

test("si el Guardián falló al revisar el último cambio, la tarjeta no dice «Guardián activo» en verde", () => {
  const f = fraseDeLaWeb(e(1, "error"), true);
  assert.equal(f.tono, "mal");
  assert.match(f.frase, /falló/);
});
