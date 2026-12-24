// Idea 8 de la ronda 4: pruebas de la app en un navegador de verdad (Playwright), en móvil y ordenador.
// Sin conexión con GitHub (se apunta a una dirección que no responde): así la prueba sale igual siempre
// y se comprueba de paso que la app aguanta sin GitHub.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { chromium, type Browser } from "playwright";

process.env.GITHUB_API = "http://127.0.0.1:9"; // nada escucha ahí: GitHub «no responde»
process.env.GITHUB_TOKEN = "ghp_sinconexion";

const PANTALLAS = { movil: { width: 390, height: 844 }, ordenador: { width: 1366, height: 900 } };
const PAGINAS = ["/", "/como-funciona", "/pendiente", "/web/victorcorts", "/web/victorcorts/informe", "/web/guardian-prueba", "/web/guardian-prueba/historial", "/probar", "/cifras", "/anadir", "/herramientas", "/herramientas/panel", "/herramientas/legal?web=victorcorts"];

async function conApp(f: (base: string, b: Browser) => Promise<void>) {
  const { crearServidor } = await import("./servidor.js");
  const s = crearServidor().listen(0, "127.0.0.1");
  await new Promise((ok) => s.once("listening", ok));
  let b: Browser | undefined;
  try {
    b = await chromium.launch();
    await f(`http://127.0.0.1:${(s.address() as AddressInfo).port}`, b);
  } finally {
    await b?.close();
    s.close();
  }
}

test("navegador: cada pantalla abre, tiene título y no se sale de lado ni da errores, en móvil y ordenador", async () => {
  await conApp(async (base, b) => {
    for (const [nombre, viewport] of Object.entries(PANTALLAS)) {
      const ctx = await b.newContext({ viewport });
      for (const ruta of PAGINAS) {
        const page = await ctx.newPage();
        const errores: string[] = [];
        page.on("pageerror", (e) => errores.push(e.message));
        const r = await page.goto(base + ruta);
        assert.equal(r?.status(), 200, `${ruta} en ${nombre}`);
        assert.equal(await page.locator("h1").count(), 1, `${ruta} en ${nombre}: un solo título`);
        const sale = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        assert.ok(sale <= 1, `${ruta} en ${nombre}: se sale ${sale} px de lado`);
        assert.deepEqual(errores, [], `${ruta} en ${nombre}: errores de JavaScript`);
        await page.close();
      }
      await ctx.close();
    }
  });
});

test("navegador: se llega a «Pendiente» desde el menú y a las reglas desde la ficha, y se pueden elegir", async () => {
  await conApp(async (base, b) => {
    const page = await b.newPage({ viewport: PANTALLAS.ordenador });
    await page.goto(base + "/");
    await page.getByRole("link", { name: "Pendiente", exact: true }).click();
    await page.waitForURL(/\/pendiente$/);
    await page.goto(base + "/web/victorcorts");
    await page.getByRole("link", { name: "Reglas del panel" }).click();
    await page.waitForURL(/\/reglas$/);
    const fila = page.locator(".tipos-regla > li").first();
    const todas = fila.locator("[data-todas]"), campos = fila.locator('input[name^="r"]');
    const cuantas = await campos.count();
    assert.ok(cuantas > 1, "una casilla por campo");
    await todas.uncheck();
    assert.equal(await fila.locator('input[name^="r"]:checked').count(), 0, "la de la fila las quita todas");
    await fila.locator("summary").click();
    await campos.first().check();
    assert.ok(await todas.evaluate((c: any) => c.indeterminate), "con unas sí y otras no, a medias");
  });
});

test("navegador: con el teclado, lo primero es «Ir al contenido»", async () => {
  await conApp(async (base, b) => {
    const page = await b.newPage();
    await page.goto(base + "/");
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.activeElement?.textContent?.trim()), "Ir al contenido");
  });
});

test("navegador: en el móvil, el menú de abajo cabe en una sola fila", async () => {
  await conApp(async (base, b) => {
    for (const width of [320, 390]) {
      const page = await b.newPage({ viewport: { width, height: 800 } });
      await page.goto(base + "/");
      const alturas = await page.locator(".menu a").evaluateAll((as) => as.map((a) => Math.round(a.getBoundingClientRect().top)));
      assert.ok(alturas.length >= 4, "al menos 4 apartados");
      assert.equal(new Set(alturas).size, 1, `${width} px: todos a la misma altura (${alturas})`);
      await page.close();
    }
  });
});

test("navegador: la pantalla pregunta sola por novedades y no falla sin GitHub", async () => {
  await conApp(async (base, b) => {
    const r = await fetch(base + "/novedades");
    assert.equal(r.headers.get("content-type"), "application/json; charset=utf-8");
    const n = await r.json();
    assert.equal(typeof n.frenados, "number");
    const page = await b.newPage();
    const pedidas: string[] = [];
    page.on("request", (q) => pedidas.push(new URL(q.url()).pathname));
    // se espera a la vez que se abre: app.js pregunta nada más cargar, y la respuesta puede llegar antes
    // de que acabe goto() (entonces esperar después no la veía y la prueba fallaba de vez en cuando)
    await Promise.all([page.waitForResponse((x) => x.url().endsWith("/novedades")), page.goto(base + "/")]);
    assert.ok(pedidas.includes("/novedades"));
  });
});

test("navegador: Mis webs es solo para trabajar (el experimento está en Resultados) y lleva a «Cómo funciona»", async () => {
  await conApp(async (base, b) => {
    const page = await b.newPage({ viewport: PANTALLAS.ordenador });
    await page.goto(base + "/");
    assert.equal(await page.getByText("Mairie d'Ajat").count(), 0, "las webs del experimento no salen en Mis webs");
    await page.getByRole("link", { name: "Resultados", exact: true }).first().click();
    await page.waitForURL(/\/cifras$/);
    assert.ok((await page.getByRole("link", { name: "Mairie d'Ajat" }).count()) > 0, "en Resultados sí, con enlace");
    await page.goto(base + "/");
    await page.getByRole("link", { name: "Cómo funciona" }).click();
    await page.waitForURL(/\/como-funciona$/);
    assert.equal(await page.locator(".puerta").count(), 2, "un cambio frenado y uno publicado, de ejemplo");
  });
});

test("navegador: «Noche neón» es siempre oscura, aunque el ordenador esté en modo claro", async () => {
  await conApp(async (base, b) => {
    const page = await b.newPage({ viewport: PANTALLAS.ordenador, colorScheme: "light" });
    await page.goto(base + "/");
    const fondo = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    assert.equal(fondo, "rgb(7, 8, 10)", "el fondo es el negro de la app");
    assert.equal(await page.getByRole("button", { name: "Claro" }).count(), 0, "ya no hay selector de tema");
  });
});

test("navegador: fluidez: el contenido sale de golpe (nada escalonado), el menú desliza lo elegido y los dibujos se trazan; con «reducir movimiento», nada se mueve", async () => {
  await conApp(async (base, b) => {
    const mover = await b.newPage({ viewport: PANTALLAS.ordenador });
    await mover.goto(base + "/web/guardian-prueba/historial");
    const vivo = await mover.evaluate(() => ({
      bloque: getComputedStyle(document.querySelector("main > :not(.banda)")!).animationName,
      menu: getComputedStyle(document.querySelector(".lateral-webs a[aria-current='page']")!, "::before").viewTransitionName,
      trazos: document.querySelectorAll(".dibujo .trazo").length,
      trazo: document.querySelector(".dibujo .trazo") ? getComputedStyle(document.querySelector(".dibujo .trazo")!).animationName : "trazar",
    }));
    assert.equal(vivo.bloque, "none", "al abrir una pantalla no se espera a ninguna animación");
    assert.equal(vivo.menu, "menu-elegido");
    assert.equal(vivo.trazo, "trazar");
    const quieto = await b.newPage({ viewport: PANTALLAS.ordenador, reducedMotion: "reduce" });
    await quieto.goto(base + "/web/guardian-prueba/historial");
    assert.equal(await quieto.evaluate(() => getComputedStyle(document.querySelector("main > :not(.banda)")!).animationName), "none");
  });
});

test("navegador: la vista previa de las páginas legales cambia mientras se escribe", async () => {
  await conApp(async (base, b) => {
    const page = await b.newPage();
    await page.goto(`${base}/herramientas/legal?web=victorcorts`);
    const hoja = page.frameLocator(".hoja-previa iframe");
    await page.fill("#titular", "Titular de prueba");
    await hoja.getByText("Titular: Titular de prueba").waitFor({ timeout: 5000 });
    await page.check("[name=s-analytics]");
    await hoja.getByText("_ga", { exact: true }).waitFor({ timeout: 5000 });
  });
});

test("navegador: si un botón tarda, sale la pantalla de espera diciendo qué se está haciendo", async () => {
  await conApp(async (base, b) => {
    const page = await b.newPage({ viewport: PANTALLAS.ordenador });
    const tarda = 1500;
    await page.route("**/actualizar", async (r) => { await new Promise((ok) => setTimeout(ok, tarda)); await r.fulfill({ status: 303, headers: { location: "/pendiente" } }).catch(() => {}); });
    // Playwright no mira la página mientras espera la respuesta: la propia página apunta lo que se ha visto
    await page.addInitScript(() => new MutationObserver(() => {
      const d = document.querySelector(".espera");
      if (d) sessionStorage.setItem("visto", `${d.getAttribute("role")}: ${d.textContent}`);
    }).observe(document, { childList: true, subtree: true }));
    await page.goto(base + "/pendiente", { waitUntil: "load" });
    await page.locator('form[action="/actualizar"] button').click();
    await page.waitForLoadState("load");
    assert.match((await page.evaluate(() => sessionStorage.getItem("visto"))) ?? "", /^status: Leyendo GitHub…/);
    assert.equal(await page.locator(".espera").count(), 0, "en la pantalla nueva ya no está");
  });
});

test("navegador: lo primero que se ve es lo guardado; si GitHub trae algo nuevo, la pantalla se pone al día sola una vez, salvo que ya la estés usando", async () => {
  await conApp(async (base, b) => {
    for (const usando of [false, true]) {
      const page = await b.newPage({ viewport: PANTALLAS.ordenador });
      let veces = 0;
      await page.route(base + "/pendiente", async (r) => {
        const x = await r.fetch();
        const texto = await x.text();
        await r.fulfill({ response: x, body: ++veces === 1 ? texto : texto.replace(/<h1>Pendiente/, "<h1>Pendiente, al día") });
      });
      await page.goto(base + "/pendiente");
      assert.equal(await page.locator("h1").innerText(), "Pendiente");
      if (usando) await page.locator("main").click({ position: { x: 5, y: 5 } });
      await page.waitForTimeout(3200);
      assert.equal(await page.locator("h1").innerText(), usando ? "Pendiente" : "Pendiente, al día");
      await page.close();
    }
  });
});

test("navegador: al ponerse al día sola, la pantalla no pierde lo que se prepara al abrirla", async () => {
  await conApp(async (base, b) => {
    const page = await b.newPage({ viewport: PANTALLAS.ordenador });
    let nuevo = false, veces = 0;
    await page.addInitScript('Object.defineProperty(Notification, "permission", { value: "default" })');
    await page.route(base + "/", async (r) => {
      const x = await r.fetch();
      // GitHub no contesta en estas pruebas y la portada sale sin el bloque de los avisos: se pone aquí
      const extra = '<span data-avisos></span><form method="post" action="/no-va"><button type="submit" id="uno">Uno</button></form><details id="plegado"><summary>Plegado</summary>x</details>';
      veces++;
      await r.fulfill({ response: x, body: (await x.text()).replace(/<h1>[^<]*/, `<h1>${nuevo ? "Nuevo" : "Igual"}`).replace("</main>", extra + "</main>") });
    });
    const boton = page.getByRole("button", { name: "Avisarme si se frena algo" });
    // sin novedades no se toca nada: el botón de los avisos lo pone el navegador y no es una novedad
    await page.goto(base + "/");
    await page.evaluate(() => ((document.querySelector("h1") as any).marca = 1));
    await page.waitForTimeout(3000);
    assert.equal(veces, 2);
    assert.equal(await page.evaluate(() => (document.querySelector("h1") as any).marca), 1, "la pantalla no se ha cambiado por otra igual");
    assert.equal(await boton.count(), 1);
    // con novedades, el botón y el seguro contra pulsar dos veces siguen ahí
    await page.goto(base + "/");
    await page.evaluate(() => ((document.querySelector("#plegado") as HTMLDetailsElement).open = true));
    nuevo = true;
    await page.waitForFunction(() => document.querySelector("h1")?.textContent === "Nuevo", undefined, { timeout: 8000 });
    assert.equal(await boton.count(), 1);
    assert.ok(await page.evaluate(() => (document.querySelector("#plegado") as HTMLDetailsElement).open), "lo que estaba abierto sigue abierto");
    await page.evaluate(() => addEventListener("submit", (e) => e.preventDefault()));
    await page.locator("#uno").click();
    assert.equal(await page.locator("#uno").getAttribute("aria-busy"), "true");
  });
});
