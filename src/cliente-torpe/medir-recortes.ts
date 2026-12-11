// Mide cuánto se recortan las fotos que YA tienen las webs de prueba, en móvil y ordenador.
// Sirve para elegir el límite del aviso (recorte.ts) y ver cuántas falsas alarmas daría:
// lo que ya está publicado y nadie ha tocado no debería avisar.
// Uso: npx tsx src/cliente-torpe/medir-recortes.ts webs/ajat-mairie.json:webs-de-prueba/ajat-mairie …
import { cpSync, mkdtempSync, readdirSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { chromium } from "playwright";
import { leerConfig } from "./config.js";
import { construir, PANTALLAS, servir } from "./detector.js";
import { FotoMedida, parteOculta } from "./recorte.js";

function paginasHtml(dir: string, max = 40): string[] {
  const r: string[] = [];
  const ver = (d: string) => {
    for (const n of readdirSync(d)) {
      if (n === "node_modules" || n.startsWith(".")) continue;
      const p = join(d, n);
      if (statSync(p).isDirectory()) ver(p);
      else if (n.endsWith(".html") && r.length < max) r.push(relative(dir, p));
    }
  };
  ver(dir);
  return r;
}

const FOTOS = `Array.from(document.images).filter((i) => i.complete && i.naturalWidth && i.offsetWidth && getComputedStyle(i).visibility !== "hidden")
  .map((i) => ({ src: i.getAttribute("src") || "", nw: i.naturalWidth, nh: i.naturalHeight, w: i.offsetWidth, h: i.offsetHeight, ajuste: getComputedStyle(i).objectFit }))`;

const browser = await chromium.launch();
for (const par of process.argv.slice(2)) {
  const [web, copia] = par.split(":");
  const cfg = leerConfig(web);
  const dir = mkdtempSync(join(tmpdir(), "recortes-"));
  cpSync(copia, dir, { recursive: true, filter: (s) => !s.includes("/.git/") });
  const b = await construir(dir, cfg.construir);
  if (!b.ok) { console.log(`${cfg.nombre}: no se genera`); continue; }
  const salida = join(dir, cfg.salida);
  const paginas = paginasHtml(salida);
  const { server, url } = await servir(salida);
  const vistas = new Map<string, number>(); // foto+pantalla → parte oculta (la peor)
  for (const [pantalla, viewport] of Object.entries(PANTALLAS)) {
    const ctx = await browser.newContext({ viewport, reducedMotion: "reduce" });
    for (const p of paginas) {
      const page = await ctx.newPage();
      try {
        await page.goto(`${url}/${p.replace(/(^|\/)index\.html$/, "$1")}`, { waitUntil: "load", timeout: 30_000 });
        await page.evaluate(`document.querySelectorAll('img[loading="lazy"]').forEach((i) => (i.loading = "eager"))`);
        await page.waitForTimeout(500);
        for (const f of (await page.evaluate(FOTOS)) as FotoMedida[]) {
          const k = `${pantalla} ${f.src}`;
          vistas.set(k, Math.max(vistas.get(k) ?? 0, parteOculta(f)));
        }
      } catch {}
      await page.close();
    }
    await ctx.close();
  }
  server.close();
  const v = [...vistas.values()];
  const tramo = (a: number, b: number) => v.filter((x) => x >= a && x < b).length;
  console.log(JSON.stringify({ web: cfg.nombre, paginas: paginas.length, fotos: v.length, sinRecorte: tramo(0, 0.005), hasta20: tramo(0.005, 0.2), de20a40: tramo(0.2, 0.4), mas40: tramo(0.4, 2), peores: [...vistas].filter(([, x]) => x >= 0.4).map(([k, x]) => `${k} ${Math.round(x * 100)} %`) }));
}
await browser.close();
