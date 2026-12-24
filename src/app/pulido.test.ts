// Pruebas del pulido de la app del 12-12-2026 (tarde): casos raros que tiraban la app o confundían.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { existsSync, readFileSync } from "node:fs";
import { crearServidor } from "./servidor.js";
import { avisoGitHub, explicarErrorGitHub, type EstadoWeb } from "./estado.js";
import { ErrorGitHub } from "./github.js";

async function conServidor(f: (base: string) => Promise<void>) {
  const s = crearServidor().listen(0, "127.0.0.1");
  await new Promise((ok) => s.once("listening", ok));
  try {
    await f(`http://127.0.0.1:${(s.address() as AddressInfo).port}`);
  } finally {
    s.close();
  }
}

test("servidor: pedir un archivo estático que no existe da 404 y la app sigue viva", async () => {
  await conServidor(async (base) => {
    // antes: readFileSync fallaba después de escribir la cabecera y el proceso entero se caía
    const r = await fetch(`${base}/estatico/no-existe.css`);
    assert.equal(r.status, 404);
    assert.equal((await fetch(`${base}/estatico/estilos.css`)).status, 200);
  });
});

test("servidor: una dirección con barra al final lleva a la misma sin barra", async () => {
  await conServidor(async (base) => {
    const r = await fetch(`${base}/web/federacion-kit/informe/`, { redirect: "manual" });
    assert.equal(r.status, 301);
    assert.equal(r.headers.get("location"), "/web/federacion-kit/informe");
    // con parámetros, se conservan
    const q = await fetch(`${base}/probar/?web=federacion-kit`, { redirect: "manual" });
    assert.equal(q.headers.get("location"), "/probar?web=federacion-kit");
  });
});

test("servidor: «¿Acertó el Guardián?» sin respuesta válida no apunta nada (no cuenta como falsa alarma)", async () => {
  await conServidor(async (base) => {
    const r = await fetch(`${base}/web/federacion-kit/veredicto/1`, { method: "POST", body: new URLSearchParams({}), redirect: "manual" });
    assert.equal(r.status, 400);
    const raro = await fetch(`${base}/web/federacion-kit/veredicto/1`, { method: "POST", body: new URLSearchParams({ acierto: "quizá" }), redirect: "manual" });
    assert.equal(raro.status, 400);
  });
});

test("servidor: «¿Acertó el Guardián?» no deja marcar un cambio que no está en el historial de esa web", async () => {
  const archivo = "datos/veredictos.jsonl";
  const antes = existsSync(archivo) ? readFileSync(archivo, "utf-8") : undefined;
  await conServidor(async (base) => {
    const r = await fetch(`${base}/web/federacion-kit/veredicto/999999`, { method: "POST", body: new URLSearchParams({ acierto: "no" }), redirect: "manual" });
    assert.equal(r.status, 404);
  });
  // y no se ha apuntado nada
  assert.equal(existsSync(archivo) ? readFileSync(archivo, "utf-8") : undefined, antes);
});

test("explicarErrorGitHub: dice en palabras normales qué pasa y qué hacer", () => {
  assert.match(explicarErrorGitHub(new ErrorGitHub(404, "GitHub respondió 404 a /repos/a/b"), "a/b"), /no encuentra «a\/b».*permiso/);
  assert.match(explicarErrorGitHub(new ErrorGitHub(401, "x"), "a/b"), /clave.*no vale/);
  assert.match(explicarErrorGitHub(new ErrorGitHub(403, "x"), "a/b"), /no deja/);
  assert.match(explicarErrorGitHub(new TypeError("fetch failed"), "a/b"), /internet/);
  assert.match(explicarErrorGitHub(new ErrorGitHub(0, "Modo sin internet: solo se enseña lo que ya estaba guardado"), "a/b"), /sin internet/i);
});

test("avisoGitHub: si solo falla una web, se dice cuál y no se tapa el resto", () => {
  const e = (nombre: string, errorGitHub?: string) => ({ web: { nombre, tipo: "cliente" }, errorGitHub }) as unknown as EstadoWeb;
  assert.equal(avisoGitHub([e("Víctor"), e("Ana")]).tipo, "nada");
  const una = avisoGitHub([e("Víctor"), e("Tierra Llana", "GitHub no encuentra «x»")]);
  assert.equal(una.tipo, "algunas");
  assert.deepEqual(una.webs.map((w) => w.web.nombre), ["Tierra Llana"]);
  assert.equal(avisoGitHub([e("Víctor", "no hay internet"), e("Ana", "no hay internet")]).tipo, "todas");
  assert.equal(avisoGitHub([e("Víctor", "Sin conectar GitHub: solo se ven los datos locales")]).tipo, "sin-token");
});

test("colores: el texto gris se lee bien (contraste de 4,5:1 o más, WCAG AA) y --control no se usa para texto", async () => {
  const { readFileSync } = await import("node:fs");
  const css = readFileSync(new URL("./estatico/estilos.css", import.meta.url), "utf-8");
  const variable = (n: string) => css.match(new RegExp(`--${n}: (#[0-9a-f]{6})`))![1];
  // luminosidad relativa y contraste, como los define la WCAG 2.1
  const lum = (h: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contraste = (a: string, b: string) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  for (const texto of ["texto", "suave", "rotulo"])
    for (const fondo of ["fondo", "suelo"]) assert.ok(contraste(variable(texto), variable(fondo)) >= 4.5, `--${texto} sobre --${fondo}`);
  assert.doesNotMatch(css, /[^-]color: var\(--control\)/);
});
