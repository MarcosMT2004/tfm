// Pruebas de «¿se ha publicado de verdad?» (idea 4 de la ronda 4).
import { test } from "node:test";
import assert from "node:assert/strict";
import { estadoPublicacion, mismaPagina, ultimaFallida } from "./publicado.js";

const guardian = (fecha: string, estado = "publicado") => ({ fecha, estado, rama: "contenido" }) as any;
const publicar = (creada: string, status: string, conclusion: string | null) => ({ creada, status, conclusion, url: "u" });
const ahora = Date.parse("2026-12-12T12:00:00Z");

test("estadoPublicacion: después de un cambio publicado por el Guardián, la publicación terminó bien", () => {
  const e = estadoPublicacion([guardian("2026-12-12T11:00:00Z")], [publicar("2026-12-12T11:01:00Z", "completed", "success")], ahora);
  assert.equal(e.tipo, "bien");
});

test("estadoPublicacion: si la publicación falla, el cliente cree que está publicado y no lo está", () => {
  const e = estadoPublicacion([guardian("2026-12-12T11:00:00Z")], [publicar("2026-12-12T11:01:00Z", "completed", "failure")], ahora);
  assert.equal(e.tipo, "fallo");
});

test("estadoPublicacion: si pasado un rato no ha empezado ninguna publicación, también es un fallo", () => {
  assert.equal(estadoPublicacion([guardian("2026-12-12T11:00:00Z")], [publicar("2026-12-12T10:00:00Z", "completed", "success")], ahora).tipo, "no-empezo");
  assert.equal(estadoPublicacion([guardian("2026-12-12T11:58:00Z")], [], ahora).tipo, "en-curso");
});

test("estadoPublicacion: sin cambios publicados del cliente no hay nada que mirar", () => {
  assert.equal(estadoPublicacion([guardian("2026-12-12T11:00:00Z", "frenado")], [], ahora).tipo, "nada");
});

test("mismaPagina: la página publicada es la del repositorio aunque cambien espacios o saltos de línea", () => {
  assert.equal(mismaPagina("<h1>Hola</h1>\n<p>a</p>", "<h1>Hola</h1>  <p>a</p>\n"), true);
  assert.equal(mismaPagina("<h1>Hola</h1>", "<h1>Adiós</h1>"), false);
});

test("mirarWebPublicada: lee la portada como un visitante y dice si es la del repositorio o si no responde", async () => {
  const { createServer } = await import("node:http");
  const { mirarWebPublicada } = await import("./publicado.js");
  const s = createServer((req, res) => (req.url === "/" ? res.end("<h1>Hola</h1>") : res.writeHead(404).end()));
  await new Promise<void>((ok) => s.listen(0, "127.0.0.1", ok));
  const url = `http://127.0.0.1:${(s.address() as any).port}`;
  try {
    assert.deepEqual(await mirarWebPublicada(url + "/", "<h1>Hola</h1>\n"), { responde: true, estado: 200, alDia: true });
    assert.equal((await mirarWebPublicada(url + "/", "<h1>Adiós</h1>")).alDia, false);
    assert.equal((await mirarWebPublicada(url + "/no-esta")).responde, false);
  } finally {
    s.close();
  }
});

test("mismaPagina: el script que Cloudflare añade solo no cuenta; uno de la web sí", () => {
  const cf = `<script>(function(){a.src='/cdn-cgi/challenge-platform/scripts/jsd/main.js'})();</script>`;
  assert.equal(mismaPagina(`<h1>Hola</h1><script>a()</script>${cf}</body>`, "<h1>Hola</h1><script>a()</script></body>"), true);
  assert.equal(mismaPagina(`<h1>Hola</h1><script>b()</script>${cf}</body>`, "<h1>Hola</h1><script>a()</script></body>"), false);
});

test("ultimaFallida: solo si la publicación más nueva que ha terminado falló", () => {
  const mal = publicar("2026-12-12T11:00:00Z", "completed", "failure");
  assert.equal(ultimaFallida([mal, publicar("2026-12-12T10:00:00Z", "completed", "success")]), mal);
  assert.equal(ultimaFallida([mal, publicar("2026-12-12T12:00:00Z", "completed", "success")]), undefined);
  assert.equal(ultimaFallida([publicar("2026-12-12T13:00:00Z", "in_progress", null), mal]), mal);
});
