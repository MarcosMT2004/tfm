// Ronda 15: de la hoja de Excel (y de «Buscar y cambiar») a la propuesta, con un GitHub de mentira.
// Lo que se comprueba es lo que llegaría a la web: ni un dato de más, ni un cambio del cliente pisado.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";

const PANEL = `content:
  - name: platos
    label: Carta
    type: file
    path: datos/platos.json
    format: json
    list: true
    fields:
      - { name: nombre, label: Nombre, type: string, required: true }
      - { name: precio, label: Precio, type: number }
      - { name: nota, label: Nota, type: string, options: { maxlength: 20 } }
`;

test("Excel y Buscar: solo se propone lo marcado, sobre lo último que ha guardado el cliente", async () => {
  let platos: object[] = [];
  const enviado: any[] = [];
  const server = createServer(async (q, res) => {
    let cuerpo = "";
    for await (const t of q) cuerpo += t;
    const u = decodeURIComponent(q.url!);
    if (q.method !== "GET") enviado.push({ u, ...JSON.parse(cuerpo) });
    const contenido = (texto: string) => ({ encoding: "base64", content: Buffer.from(texto).toString("base64") });
    const r = q.method !== "GET" ? { sha: "nuevo", html_url: "https://github.com/yo/w/pull/7" }
      : u.includes("/contents/.pages.yml") ? contenido(PANEL)
      : u.includes("/contents/datos/platos.json") ? contenido(JSON.stringify(platos))
      : u.includes("/git/trees/") ? { tree: [".pages.yml", "datos/platos.json"].map((path) => ({ path, type: "blob", size: 9, sha: "x" })) }
      : u.includes("/git/commits/") ? { tree: { sha: "arbol" } }
      : { object: { sha: "base" } };
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(r));
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  process.env.GITHUB_API = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  process.env.GITHUB_TOKEN = "ghp_dementira";
  process.env.GUARDIAN_CACHE_DISCO = join(mkdtempSync(join(tmpdir(), "r15-")), "memoria.json"); // sin lo que la app haya leído de verdad
  const { proponerExcel, paginaExcel } = await import("./paginas/excel.js");
  const { proponerCambio } = await import("./paginas/buscar.js");
  /** Lo que se lee en la pantalla: si algo falla, sale una línea y no la página entera. */
  const leer = (h: string | { redirigir: string }) => typeof h !== "string" ? h.redirigir : h.slice(h.indexOf("<main")).replace(/<(?!a )[^>]*>/g, " ").replace(/\s+/g, " ").slice(0, 1500);
  /** Lo que quedaría en la web si se acepta la última propuesta. */
  const quedaria = () => JSON.parse(enviado.filter((x) => x.u.endsWith("/git/trees")).at(-1).tree[0].content);
  try {
    platos = [{ nombre: "Gazpacho", precio: 6, nota: "Frío", interno: "a1" }, { nombre: "Pisto", precio: 9 }, { nombre: "Flan", precio: 4 }];
    const v = { web: "tierra-llana", destino: (await destinoDe(paginaExcel)), tabla: "Nombre\tPrecio\tNota\ngazpacho\t6,50\t\nPisto\t10\t\nTarta\t1.200\tDe boda" };

    // el cliente cambia la nota mientras Marcos mira la tabla; y Marcos desmarca el pisto (fila 2)
    platos[0] = { nombre: "Gazpacho", precio: 6, nota: "Muy frío", interno: "a1" };
    assert.match(leer(await proponerExcel({ ...v, vistas: "1,2,3", si1: "si", si3: "si" })), /\/propuesta\/7$/);
    assert.deepEqual(quedaria(), [{ nombre: "Gazpacho", precio: 6.5, nota: "Muy frío", interno: "a1" }, { nombre: "Pisto", precio: 9 }, { nombre: "Flan", precio: 4 }, { nombre: "Tarta", precio: 1200, nota: "De boda" }]);
    assert.equal(enviado.at(-1).base, "contenido");
    assert.match(enviado.at(-1).body, /Gazpacho.*de «6» a «6,5/);
    assert.doesNotMatch(enviado.at(-1).body, /Pisto|Se quita/);

    // una celda que no cabe no se propone: vuelve la tabla para corregirla
    const antes = enviado.length;
    assert.match(leer(await proponerExcel({ ...v, tabla: "Nombre\tNota\nPisto\tUna nota que no cabe en la carta" })), /corregir/i);
    assert.equal(enviado.length, antes);

    // Buscar: cambia solo el texto marcado (en otra web: de esta se acaba de leer la carta de antes)
    platos = [{ nombre: "Pisto manchego", nota: "manchego" }, { nombre: "Queso manchego" }];
    const pagina = await (await import("./paginas/buscar.js")).paginaBuscar({ q: "manchego", nuevo: "toledano" });
    const claves = [...pagina.matchAll(/name="(guardian-prueba\|[^"]+)"/g)].map((m) => m[1].replaceAll("&quot;", '"').replaceAll("&gt;", ">"));
    assert.equal(claves.length, 3);
    assert.match(leer(await proponerCambio({ q: "manchego", nuevo: "toledano", [claves[2]]: "si" })), /\/propuesta\/7$/);
    assert.deepEqual(quedaria(), [{ nombre: "Pisto manchego", nota: "manchego" }, { nombre: "Queso toledano" }]);
  } finally {
    server.close();
  }
});

/** El nombre interno del apartado, sacado de la pantalla como lo haría el navegador. */
async function destinoDe(paginaExcel: (v: Record<string, string>) => Promise<string>): Promise<string> {
  return (await paginaExcel({ web: "tierra-llana" })).match(/name="destino" value="([^"]+)"/)![1].replaceAll("&gt;", ">");
}
