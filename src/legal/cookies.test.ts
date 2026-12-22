// El aviso de cookies, en un navegador de verdad: nada de fuera se carga sin permiso.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium } from "playwright";

const AVISO = readFileSync("plantillas/cookies/cookies.js", "utf-8");
const PAGINA = `<!doctype html><html lang="es"><meta charset="utf-8"><title>Bar</title><body><h1>Bar</h1><a href="#cookies">Cookies</a>
<script type="text/plain" data-permiso src="https://medidor.example/m.js"></script>
<iframe data-permiso data-src="https://videos.example/v" title="Vídeo"></iframe>
<script src="/cookies.js" data-politica="/politica.html"></script></body></html>`;

test("sin permiso no se pide nada fuera; al aceptar, sí; y se puede cambiar de idea", async () => {
  const navegador = await chromium.launch();
  try {
    const p = await (await navegador.newContext({ serviceWorkers: "block" })).newPage();
    let fuera: string[] = [];
    await p.route("**/*", (r) => {
      const u = new URL(r.request().url());
      if (u.hostname !== "bar.example") fuera.push(u.hostname);
      if (u.pathname === "/cookies.js") return r.fulfill({ contentType: "text/javascript", body: AVISO });
      if (u.pathname === "/m.js") return r.fulfill({ contentType: "text/javascript", body: "window.medido = true" });
      return r.fulfill({ contentType: "text/html", body: u.hostname === "bar.example" ? PAGINA : "vídeo" });
    });
    const abrir = () => p.goto("https://bar.example/", { waitUntil: "load" });
    await abrir();
    assert.deepEqual(fuera, []);
    assert.equal(await p.locator("#aviso-cookies a").getAttribute("href"), "/politica.html");
    const [a, b] = await p.locator("#aviso-cookies button").evaluateAll((bs) => bs.map((x) => `${x.getBoundingClientRect().width} ${getComputedStyle(x).backgroundColor}`));
    assert.equal(a, b, "rechazar y aceptar, iguales");

    await p.getByRole("button", { name: "Rechazar" }).click();
    await abrir();
    assert.equal(await p.locator("#aviso-cookies").count(), 0, "ya ha contestado: no se le vuelve a preguntar");
    assert.deepEqual(fuera, []);

    await p.getByRole("link", { name: "Cookies" }).click();
    await p.getByRole("button", { name: "Aceptar" }).click();
    await p.waitForFunction(() => (window as any).medido && document.querySelector("iframe")!.src);
    assert.deepEqual([...new Set(fuera)].sort(), ["medidor.example", "videos.example"]);

    await p.getByRole("link", { name: "Cookies" }).click();
    fuera = [];
    await Promise.all([p.waitForEvent("load"), p.getByRole("button", { name: "Rechazar" }).click()]);
    assert.deepEqual(fuera, [], "al retirar el permiso se deja de cargar");

    await p.evaluate(() => localStorage.setItem("permiso-cookies", JSON.stringify({ acepta: false, cuando: Date.now() - 731 * 864e5 })));
    await abrir();
    assert.equal(await p.locator("#aviso-cookies").count(), 1, "a los dos años se vuelve a preguntar");
  } finally {
    await navegador.close();
  }
});
