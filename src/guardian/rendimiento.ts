// Mejora 4 de la segunda tanda (2026-12-16): velocidad y Google en cada cambio.
//
// En la página que enseña la vista previa, antes y después del cambio, se mide:
//   - cuánto pesa (bytes de todo lo que baja el navegador) y cuántos archivos: es lo que hace lenta una web
//     en el móvil. Se mide el peso y no el tiempo, porque el tiempo en GitHub cambia de una vez a otra;
//   - lo básico para Google: título de la pestaña, descripción, un título principal (H1), descripción de las
//     fotos (alt) e idioma.
// Solo se avisa de lo que empeora con este cambio, y nunca frena: la web sigue funcionando.
// (Descartado Lighthouse: es una dependencia grande y tarda; esto basta y se explica en dos líneas.)
import { chromium } from "playwright";
import type { Aviso } from "./comprobaciones.js";
import { servir } from "../cliente-torpe/detector.js";

export interface Medida {
  bytes: number;
  archivos: number;
  titulo: string;
  descripcion: string;
  h1: number;
  fotosSinAlt: number;
  idioma: string;
}

const MB = 1048576;
const tam = (b: number) => (b >= MB ? `${(b / MB).toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
const TITULO_MAX = 65; // letras que enseña Google de un título

/** Lo que empeora entre dos medidas de la misma página (avisos leves). */
export function avisosDeRendimiento(antes: Medida, despues: Medida, pagina = "/"): Aviso[] {
  const avisos: Aviso[] = [];
  const donde = `Página ${pagina}`;
  const leve = (que: string, hacer: string) => avisos.push({ grave: false, donde, que, hacer });
  // un 30 % más y al menos 300 KB más: una foto enorme, un vídeo, un mapa…
  if (despues.bytes > antes.bytes * 1.3 && despues.bytes - antes.bytes > 300 * 1024)
    leve(`pasa de ${tam(antes.bytes)} a ${tam(despues.bytes)}: tardará más en abrir en el móvil y Google la valora peor`, "mira si hay una foto o un vídeo muy pesado; una foto de 2000 píxeles basta");
  if (antes.titulo && !despues.titulo) leve("se queda sin título en la pestaña del navegador (es lo que enseña Google en sus resultados)", "rellena el título de la página en el panel");
  else if (antes.titulo.length <= TITULO_MAX && despues.titulo.length > TITULO_MAX) leve(`el título de la pestaña tiene ${despues.titulo.length} letras: Google lo cortará a unas ${TITULO_MAX}`, "acórtalo dejando lo importante al principio");
  if (antes.descripcion && !despues.descripcion) leve("se queda sin descripción para Google (la frase que sale debajo del título en los resultados)", "rellena la descripción de la página en el panel");
  if (antes.h1 > 0 && despues.h1 === 0) leve("se queda sin título principal (H1): Google no sabe bien de qué trata", "rellena el título de la página en el panel");
  const sinAlt = despues.fotosSinAlt - antes.fotosSinAlt;
  if (sinAlt > 0) leve(`${sinAlt === 1 ? "1 foto nueva" : `${sinAlt} fotos nuevas`} sin descripción (texto alternativo): Google y las personas ciegas no saben qué ${sinAlt === 1 ? "es" : "son"}`, "rellena «qué se ve en la foto» en el panel");
  if (antes.idioma && !despues.idioma) leve("se queda sin idioma: Google puede enseñarla traducida o a quien no toca", "revisa la plantilla (lo pone el código, no el panel)");
  return avisos;
}

// Se manda como texto al navegador (con tsx, una función se transforma y allí falla: ver detector.ts).
const LEER = `(() => ({
  titulo: document.title.trim(),
  descripcion: (document.querySelector('meta[name="description"]')?.getAttribute("content") ?? "").trim(),
  h1: document.querySelectorAll("h1").length,
  fotosSinAlt: [...document.images].filter((i) => !i.hasAttribute("alt")).length,
  idioma: document.documentElement.lang ?? "",
}))()`;

/** Mide una página de una web generada (la carpeta), como un móvil. */
export async function medirPagina(web: string, pagina: string): Promise<Medida> {
  const s = await servir(web);
  const navegador = await chromium.launch();
  try {
    const page = await navegador.newPage({ viewport: { width: 390, height: 844 } });
    let bytes = 0;
    let archivos = 0;
    let enCamino = 0;
    // Cada archivo lo pide Node, que cuenta lo que ocupa, y se lo pasa al navegador. El tamaño que dice Chrome no vale:
    // se dejaba fotos sin contar, y la misma página pesaba 59 KB una vez y 255 la siguiente (mes simulado del 23-12).
    await page.route("**", async (ruta) => {
      enCamino++;
      try {
        const respuesta = await ruta.fetch({ timeout: 10_000 });
        const cuerpo = await respuesta.body();
        archivos++;
        bytes += cuerpo.length;
        await ruta.fulfill({ response: respuesta, body: cuerpo });
      } catch {
        await ruta.abort().catch(() => {}); // no existe, no contesta o la página ya se cerró: no cuenta
      }
      enCamino--;
    });
    await page.goto(`${s.url}/${pagina.replace(/index\.html$/, "")}`, { waitUntil: "load" });
    // lo que carga al bajar (fotos «lazy»): se baja poco a poco hasta el final
    await page.evaluate(`(async () => { for (let y = 0; y < Math.min(document.body.scrollHeight, 40000); y += 800) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 30)); } scrollTo(0, document.body.scrollHeight); })()`);
    // y se espera a que llegue todo, 10 segundos como mucho: con una pausa fija, lo que tardaba no se contaba
    const limite = Date.now() + 10_000;
    do await page.waitForTimeout(500);
    while (enCamino > 0 && Date.now() < limite);
    const datos = (await page.evaluate(LEER)) as Omit<Medida, "bytes" | "archivos">;
    return { bytes, archivos, ...datos };
  } finally {
    await navegador.close();
    s.server.close();
  }
}
