// «Prueba con usuarios» en el navegador: el guion entero y, sobre todo, que durante la prueba nada se envía.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";

process.env.GITHUB_API = "http://127.0.0.1:9";
process.env.GITHUB_TOKEN = "ghp_sinconexion";
const ARCHIVO = (process.env.PRUEBA_USUARIOS = join(mkdtempSync(join(tmpdir(), "usuarios-")), "p.json"));

test("un cliente hace sus dos tareas, el cuestionario y las preguntas; mientras, los botones no envían nada", async () => {
  const { crearServidor } = await import("./servidor.js");
  const s = crearServidor().listen(0, "127.0.0.1");
  await new Promise((ok) => s.once("listening", ok));
  const base = `http://127.0.0.1:${(s.address() as AddressInfo).port}`;
  const b = await chromium.launch();
  try {
    const p = await b.newPage();
    const pulsar = (t: string) => p.getByRole("button", { name: t, exact: true }).click();
    await p.goto(`${base}/cifras/usuarios`);
    await pulsar("Es cliente");
    await p.getByText("Tarea 1 de 2").waitFor();
    await p.getByText("Imagina que eres Víctor").waitFor(); // a un cliente se le dice quién es
    const [app] = await Promise.all([p.waitForEvent("popup"), pulsar("Empezar")]); // la app se abre sola, en la portada
    assert.equal(new URL(app.url()).pathname, "/");
    await p.locator(".cronometro").waitFor();
    assert.equal(await p.getByText("Hecha si").isVisible(), false, "la solución no está a la vista: los dos miran la misma pantalla");
    const veredictos = existsSync("datos/veredictos.jsonl") ? readFileSync("datos/veredictos.jsonl", "utf-8") : "";
    for (const ruta of ["/web/victorcorts/guardian", "/web/victorcorts/reglas", "/web/victorcorts/veredicto/1", "/herramientas/aviso"]) {
      const r = await p.request.post(base + ruta, { form: { acierto: "si" } });
      const t = await r.text();
      assert.match(t, /No se ha enviado ni cambiado nada/, ruta);
      assert.doesNotMatch(t, /era este/, "no dice si ha acertado");
    }
    assert.equal(existsSync("datos/veredictos.jsonl") ? readFileSync("datos/veredictos.jsonl", "utf-8") : "", veredictos);
    await p.fill("#nota", "No vio el aviso rojo");
    await pulsar("Con ayuda");
    await p.getByText("Tarea 2 de 2").waitFor();
    // entre tarea y tarea, con el cronómetro parado, tampoco
    assert.match(await (await p.request.post(`${base}/web/victorcorts/reglas`)).text(), /No se ha enviado/);
    await pulsar("Saltarla");
    for (let i = 0; i < 10; i++) await p.locator(`input[name=s${i}][value="${i % 2 ? 2 : 4}"]`).check();
    await pulsar("Terminar el cuestionario");
    await p.fill("#a0", "Encontrar el correo");
    await pulsar("Terminar");
    await p.getByText("75 sobre 100").waitFor();
    // terminada la prueba, los botones vuelven a funcionar
    assert.doesNotMatch(await (await p.request.post(`${base}/web/no-existe/guardian`)).text(), /No se ha enviado/);
    await p.goto(`${base}/cifras/usuarios`);
    await p.getByText("0 de 1").waitFor();
    assert.match(await (await p.request.get(`${base}/cifras/usuarios/resultados.md`)).text(), /P1 \| cliente[\s\S]*No vio el aviso rojo/);

    // una tarea olvidada no deja la app bloqueada para siempre
    const { pruebaEnMarcha } = await import("./paginas/usuarios.js");
    const ps = JSON.parse(readFileSync(ARCHIVO, "utf-8"));
    delete ps[0].terminada;
    ps[0].ultima = new Date().toISOString();
    writeFileSync(ARCHIVO, JSON.stringify(ps));
    assert.equal(pruebaEnMarcha(), "P1");
    assert.equal(pruebaEnMarcha(Date.now() + 31 * 60_000), undefined);
  } finally {
    await b.close();
    s.close();
  }
});
