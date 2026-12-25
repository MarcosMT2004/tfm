// Revisión del código del 23-12-2026: lo que podía leer los datos de la app desde fuera o tirarla entera.
import { test } from "node:test";
import assert from "node:assert/strict";
import { rmSync } from "node:fs";
import { request } from "node:http";
import type { AddressInfo } from "node:net";
import { crearServidor } from "./servidor.js";
import { avisos, lanzar, type Paso, type Tarea } from "./tareas.js";

// La app lee el token una sola vez y lo recuerda: el de mentira se pone antes de la primera lectura. Si no,
// en un ordenador sin token (GitHub Actions) recordaría «no hay» y la prueba de abajo fallaría.
process.env.GITHUB_TOKEN = "ghp_dementira";

/** Pide una dirección tal cual, con la cabecera Host que se quiera (fetch no deja ponerla). */
function pedir(puerto: number, path: string, host = `127.0.0.1:${puerto}`, metodo = "GET", cuerpo = ""): Promise<{ estado: number; cabeceras: Record<string, any>; texto: string }> {
  return new Promise((ok, mal) => {
    const r = request({ port: puerto, host: "127.0.0.1", path, method: metodo, headers: { Host: host, "Content-Type": "application/x-www-form-urlencoded" } }, (res) => {
      let texto = "";
      res.on("data", (d) => (texto += d)).on("end", () => ok({ estado: res.statusCode!, cabeceras: res.headers, texto }));
    });
    r.on("error", mal).end(cuerpo);
  });
}
async function conServidor(f: (puerto: number) => Promise<void>) {
  const s = crearServidor().listen(0, "127.0.0.1");
  await new Promise((ok) => s.once("listening", ok));
  try {
    await f((s.address() as AddressInfo).port);
  } finally {
    s.close();
  }
}

test("servidor: solo contesta a este ordenador por su nombre; una web que se haga pasar por él no lee nada", async () => {
  await conServidor(async (p) => {
    assert.equal((await pedir(p, "/datos/mis-datos.zip", "malvada.com")).estado, 403);
    assert.equal((await pedir(p, "/herramientas", `malvada.com:${p}`)).estado, 403);
    for (const h of ["localhost", "127.0.0.1", "[::1]"]) assert.equal((await pedir(p, "/herramientas", `${h}:${p}`)).estado, 200, h);
  });
});

test("servidor: otra página no puede meter la app en un marco, ni se ejecuta un script que no sea suyo", async () => {
  await conServidor(async (p) => {
    const { cabeceras } = await pedir(p, "/herramientas");
    assert.match(cabeceras["content-security-policy"], /frame-ancestors 'self'/);
    assert.match(cabeceras["content-security-policy"], /script-src 'self'/);
    assert.equal(cabeceras["x-content-type-options"], "nosniff");
  });
});

test("servidor: una dirección imposible no tira la app ni manda a otra web", async () => {
  await conServidor(async (p) => {
    assert.equal((await pedir(p, "//")).estado, 200);
    assert.equal((await pedir(p, "/herramientas")).estado, 200, "la app sigue viva");
    const r = await pedir(p, "/.//malvada.com/");
    assert.ok(!String(r.cabeceras.location ?? "").startsWith("//"), String(r.cabeceras.location));
  });
});

test("servidor: un formulario demasiado grande se explica, no se corta la conexión", async () => {
  await conServidor(async (p) => {
    const r = await pedir(p, "/herramientas/material", undefined, "POST", `nombre=${"a".repeat(300_000)}`);
    assert.equal(r.estado, 413);
    assert.match(r.texto, /demasiado grande/i);
  });
});

/** Lanza un paso y espera a que acabe. */
async function correrPaso(codigo: string, paso: Partial<Paso> = {}): Promise<Tarea> {
  const t = lanzar({ titulo: "prueba", webId: `prueba-seguridad-${Math.random().toString(36).slice(2, 8)}`, pasos: [{ titulo: "paso", orden: process.execPath, args: ["-e", codigo], ...paso }] });
  await new Promise((ok) => avisos.once(`fin:${t.id}`, ok));
  for (const x of ["json", "log"]) rmSync(`datos/tareas/${t.id}.${x}`, { force: true }); // que no salga en la lista de la app
  return t;
}

test("tareas: el código de una web ajena no recibe el token de GitHub", async () => {
  const mirar = "console.log('veo:' + [process.env.GITHUB_TOKEN, process.env.GH_TOKEN, process.env.GUARDIAN_TOKEN].filter(Boolean).length)";
  assert.ok((await correrPaso(mirar)).lineas.includes("veo:0"));
  assert.ok(!(await correrPaso(mirar, { conToken: true })).lineas.includes("veo:0"), "el que lo pide, sí");
});

test("tareas: una tilde partida entre dos trozos se lee bien, y los avisos no se mezclan con lo demás", async () => {
  const t = await correrPaso(`const b = Buffer.from("reseñas\\n"); process.stdout.write(b.subarray(0, 5)); setTimeout(() => process.stderr.write("un aviso\\n"), 60); setTimeout(() => process.stdout.write(b.subarray(5)), 120);`);
  assert.ok(t.lineas.includes("reseñas"), t.lineas.join("|"));
  assert.ok(t.lineas.includes("un aviso"));
});

test("servidor: buscar en muchas webs, recuperar o mudar muchas direcciones manda formularios largos, y caben", async () => {
  await conServidor(async (p) => {
    const cuerpo = "x=" + "a".repeat(150_000);
    for (const r of ["/herramientas/buscar", "/herramientas/tiempo", "/herramientas/mudanza/bar.example.com/archivo", "/herramientas/mudanza/bar.example.com/proponer"])
      assert.notEqual((await pedir(p, r, undefined, "POST", cuerpo)).estado, 413, r);
  });
});

test("servidor: otra página abierta en el navegador no puede pedirle fotos ni datos; un enlace a la app sí se abre", async () => {
  await conServidor(async (p) => {
    const con = (sitio: string, modo: string) => new Promise<number>((ok, mal) => request({ port: p, host: "127.0.0.1", path: "/herramientas", headers: { "Sec-Fetch-Site": sitio, "Sec-Fetch-Mode": modo } }, (r) => (r.resume(), ok(r.statusCode!))).on("error", mal).end());
    assert.equal(await con("cross-site", "no-cors"), 403);
    assert.equal(await con("same-site", "cors"), 403, "otro programa en otro puerto de este ordenador");
    assert.equal(await con("cross-site", "navigate"), 200);
    assert.equal(await con("same-origin", "cors"), 200);
    assert.equal(await con("none", "navigate"), 200);
  });
});
