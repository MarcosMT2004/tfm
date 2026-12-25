// El texto que ve la visita, ya con el JavaScript hecho. Solo para webs sin paso de generar (como Tierra
// Llana): su HTML no cambia nunca y trae un texto «de reserva» que el JavaScript sustituye por lo de
// datos/*.json al abrir la página. Leer el HTML del disco daría siempre ese texto viejo, y el Guardián
// creería que el cambio del cliente «no aparece en la web» (falsa alarma encontrada el 12-12-2026).
import { chromium } from "playwright";
import { servir } from "../cliente-torpe/detector.js";

/** Abre cada página de `carpeta` en un navegador y junta su texto visible (document.body.innerText). En `html` deja cómo queda cada una. */
export async function textoPintado(carpeta: string, paginas: string[], html?: Map<string, string>): Promise<string> {
  const s = await servir(carpeta);
  const navegador = await chromium.launch();
  const textos: string[] = [];
  try {
    for (const pagina of paginas) {
      const page = await navegador.newPage({ reducedMotion: "reduce" });
      try {
        const r = await page.goto(`${s.url}/${pagina.replace(/index\.html$/, "")}`, { waitUntil: "load" });
        if (!r || r.status() >= 400) continue; // página que no existe: no aporta texto
        // los datos llegan con fetch después de «load»: se espera a que la red se calme, como mucho 5 s
        await page.waitForLoadState("networkidle", { timeout: 5000 }).catch(() => {});
        textos.push(await page.evaluate("document.body ? document.body.innerText : ''"));
        html?.set(pagina, await page.content());
      } finally {
        await page.close();
      }
    }
  } finally {
    await navegador.close();
    s.server.close();
  }
  return textos.join(" ");
}
