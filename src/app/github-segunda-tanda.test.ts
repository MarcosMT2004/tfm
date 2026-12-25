// Segunda tanda de mejoras (2026-12-16), lo que la app pide a GitHub: vista previa, arreglo y deshacer.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { rmSync } from "node:fs";
import type { AddressInfo } from "node:net";
import type { IncomingMessage, ServerResponse } from "node:http";

// un solo GitHub de mentira para todo el archivo (github.ts lee la dirección una vez, al cargarse)
let responder: (req: IncomingMessage, res: ServerResponse) => void = (_q, r) => r.writeHead(404).end("{}");
const server = createServer((q, r) => responder(q, r));
const listo = new Promise<void>((ok) => server.listen(0, "127.0.0.1", () => {
  process.env.GITHUB_API = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  process.env.GITHUB_TOKEN = "ghp_dementira";
  ok();
}));
server.unref();

const REPO = "prueba-imagen/web";
const CACHE = "datos/cache/artefactos/prueba-imagen__web";

/** ZIP mínimo (archivos guardados tal cual), como un artefacto de GitHub. */
function zip(archivos: [string, Buffer][]): Buffer {
  const partes: Buffer[] = [];
  const indice: Buffer[] = [];
  let pos = 0;
  for (const [nombre, datos] of archivos) {
    const n = Buffer.from(nombre);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt32LE(datos.length, 18);
    local.writeUInt32LE(datos.length, 22);
    local.writeUInt16LE(n.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt32LE(datos.length, 20);
    central.writeUInt32LE(datos.length, 24);
    central.writeUInt16LE(n.length, 28);
    central.writeUInt32LE(pos, 42);
    partes.push(local, n, datos);
    indice.push(central, n);
    pos += 30 + n.length + datos.length;
  }
  const fin = Buffer.alloc(22);
  fin.writeUInt32LE(0x06054b50, 0);
  fin.writeUInt16LE(archivos.length, 8);
  fin.writeUInt16LE(archivos.length, 10);
  fin.writeUInt32LE(indice.reduce((s, b) => s + b.length, 0), 12);
  fin.writeUInt32LE(pos, 16);
  return Buffer.concat([...partes, ...indice, fin]);
}

test("imagenDelArtefacto: baja comparacion.png del artefacto una sola vez y no sirve otros archivos", async () => {
  const png = Buffer.from("89504e47-imagen-de-mentira");
  let bajadas = 0;
  await listo;
  responder = (req, res) => {
    const u = req.url!;
    if (u.endsWith("/runs/7/artifacts")) return res.end(JSON.stringify({ artifacts: [{ id: 70, name: "guardian", expired: false }] }));
    if (u.endsWith("/artifacts/70/zip")) {
      bajadas++;
      return res.end(zip([["aviso.md", Buffer.from("# hola")], ["capturas/comparacion.png", png]]));
    }
    res.writeHead(404).end("{}");
  };
  rmSync(CACHE, { recursive: true, force: true });
  const { imagenDelArtefacto } = await import("./github.js");
  try {
    assert.deepEqual(await imagenDelArtefacto(REPO, 7, "comparacion.png"), png);
    assert.deepEqual(await imagenDelArtefacto(REPO, 7, "comparacion.png"), png);
    assert.equal(bajadas, 1, "la segunda vez sale del disco");
    assert.equal(await imagenDelArtefacto(REPO, 7, "panel.png"), undefined, "no está en el artefacto");
    assert.equal(await imagenDelArtefacto(REPO, 7, "../aviso.md"), undefined, "solo imágenes .png por su nombre");
  } finally {
    rmSync(CACHE, { recursive: true, force: true });
  }
});

test("arregloDeEjecucion: los archivos arreglados del artefacto, y si el cliente ya los ha vuelto a cambiar", async () => {
  const { huellaGit } = await import("../guardian/arreglos.js");
  const guardado = Buffer.from('{"lema":"Pintura y Supercalifragilisticoespialidosamente"}\n');
  const arreglado = Buffer.from('{"lema":"Pintura…"}\n');
  const json = { textos: [{ etiqueta: "Portada › Lema", archivo: "datos/inicio.json", antes: "Pintura y Supercali…", propuesto: "Pintura…" }], fotos: [], huellas: { "datos/inicio.json": huellaGit(guardado) } };
  let enGitHub = guardado;
  await listo;
  responder = (req, res) => {
    const u = req.url!;
    if (u.endsWith("/runs/8/artifacts")) return res.end(JSON.stringify({ artifacts: [{ id: 80, name: "guardian", expired: false }] }));
    if (u.endsWith("/artifacts/80/zip")) return res.end(zip([["aviso.md", Buffer.from("#")], ["arreglo/arreglo.json", Buffer.from(JSON.stringify(json))], ["arreglo/datos/inicio.json", arreglado]]));
    if (u.includes("/contents/datos/inicio.json?ref=contenido")) return res.end(JSON.stringify({ sha: huellaGit(enGitHub) }));
    res.writeHead(404).end("{}");
  };
  const { arregloDeEjecucion } = await import("./github.js");
  try {
    const a = await arregloDeEjecucion(REPO, 8);
    assert.deepEqual([...a!.archivos.keys()], ["datos/inicio.json"]);
    assert.deepEqual(a!.archivos.get("datos/inicio.json"), arreglado);
    assert.deepEqual(a!.cambiados, []);
    assert.match(a!.frases[0], /Recortar «Portada › Lema» a «Pintura…»/);
    enGitHub = Buffer.from('{"lema":"Otra cosa que guardó después"}\n');
    assert.deepEqual((await arregloDeEjecucion(REPO, 8))!.cambiados, ["datos/inicio.json"]);
  } finally {
    responder = (_q, r) => r.writeHead(404).end("{}");
  }
});

test("arregloDeEjecucion: solo vale para textos y fotos del cliente; si trae otra cosa, no se propone nada", async () => {
  await listo;
  const { arregloDeEjecucion } = await import("./github.js");
  try {
    for (const [n, ruta] of [".github/workflows/x.yml", ".guardian.json", "package.json", "build.mjs", "datos/../.pages.yml", "datos/otro.json"].entries()) {
      const id = 900 + n;
      const huellas = ruta === "datos/otro.json" ? {} : { [ruta]: "x" }; // el último es de contenido, pero no dice de qué versión sale
      responder = (req, res) => {
        if (req.url!.endsWith(`/runs/${id}/artifacts`)) return res.end(JSON.stringify({ artifacts: [{ id, name: "guardian", expired: false }] }));
        if (req.url!.endsWith(`/artifacts/${id}/zip`)) return res.end(zip([["arreglo/arreglo.json", Buffer.from(JSON.stringify({ textos: [], fotos: [], huellas }))], [`arreglo/${ruta}`, Buffer.from("x")]]));
        res.writeHead(404).end("{}");
      };
      await assert.rejects(arregloDeEjecucion(REPO, id), /no es un texto ni una foto/, ruta);
    }
  } finally {
    responder = (_q, r) => r.writeHead(404).end("{}");
  }
});

test("lanzarFlujo: «Deshacer» se lanza en la rama del cliente con lo que se ha elegido", async () => {
  await listo;
  let pedido: { url: string; metodo: string; cuerpo: any } | undefined;
  responder = (req, res) => {
    let b = "";
    req.on("data", (c) => (b += c));
    req.on("end", () => {
      pedido = { url: req.url!, metodo: req.method!, cuerpo: JSON.parse(b || "{}") };
      res.writeHead(204).end();
    });
  };
  const { lanzarFlujo } = await import("./github.js");
  await lanzarFlujo(REPO, "deshacer.yml", "contenido", { hasta: "ayer" });
  assert.equal(pedido?.metodo, "POST");
  assert.match(pedido!.url, /\/repos\/prueba-imagen\/web\/actions\/workflows\/deshacer\.yml\/dispatches$/);
  assert.deepEqual(pedido!.cuerpo, { ref: "contenido", inputs: { hasta: "ayer" } });
});
