// Pruebas de la visita del examen, con una web de mentira en este ordenador (ronda 8, función 6).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { puntuar } from "./puntuar.js";
import { elegirPaginas, visitar } from "./visitar.js";

const PAGINAS: Record<string, string> = {
  "/": `<!doctype html><html lang="es"><head><title>Bar Mar</title><meta name="description" content="Tapas"><meta name="viewport" content="width=device-width"></head>
    <body><h1>Bar</h1><p>Llama al 600 11 22 33</p><a href="/carta.html">Carta</a><a href="/carta.html"></a> <a href="/no-existe">Reservas</a><img src="/falta.png" alt="x"><footer>© 2019</footer></body></html>`,
  "/carta.html": `<!doctype html><html><head><title>Carta</title></head><body><h1>Carta</h1><div style="width:900px">ancha</div><form><input type="email"></form><script>noExiste()</script></body></html>`,
};

test("visitar: abre la web como un móvil y encuentra lo que se ha metido mal a propósito", async () => {
  const pedidas: string[] = [];
  const s = createServer((req, res) => {
    pedidas.push(`${req.method} ${req.url}`);
    const p = PAGINAS[req.url!];
    res.writeHead(p ? 200 : 404, { "Content-Type": "text/html; charset=utf-8", ...(req.url === "/" && { "Content-Security-Policy": "script-src 'self'" }) }).end(p ?? "no");
  });
  await new Promise<void>((ok) => s.listen(0, "127.0.0.1", ok));
  try {
    const v = await visitar(`http://127.0.0.1:${(s.address() as any).port}/`, { sinRed: true });
    const [portada, carta] = v.paginas;
    assert.deepEqual(v.paginas.map((p) => p.ruta).sort(), ["/", "/carta.html", "/no-existe"]);
    assert.equal(portada.telefonos, 1);
    assert.equal(portada.enlacesTel, 0);
    assert.equal(portada.anio, 2019);
    assert.deepEqual(portada.rotos, ["/falta.png"]);
    assert.ok(carta.desborda > 100 || !carta.viewport);
    assert.equal(carta.erroresJs, 1);
    assert.equal(carta.formularios, 1);
    assert.ok(portada.accesibilidad["link-name"], "se mira la accesibilidad aunque la web prohíba programas de fuera");
    const e = puntuar(v);
    assert.ok(e.nota < 75, `nota ${e.nota}`);
    assert.ok(pedidas.every((p) => /^(GET|HEAD) /.test(p)), "solo lee");
  } finally {
    s.close();
  }
});

test("elegirPaginas: las de la raíz y una de cada carpeta, sin PDF ni repetidas", () => {
  const b = "https://x.es";
  assert.deepEqual(elegirPaginas([`${b}/carta`, `${b}/carta`, `${b}/n/1`, `${b}/n/2`, `${b}/n/3`, `${b}/menu.pdf`, `${b}/contacto`], 3), [`${b}/carta`, `${b}/contacto`, `${b}/n/1`]);
});
