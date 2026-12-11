// Idea 9 de la tercera ronda: el aviso al cliente lleva dos capturas del móvil, antes y después, de la
// página donde se ve su cambio. Lo piden en Pages CMS (#190 «Website Preview Support», #462). Así el
// cliente ve lo que pasa sin entender el aviso: «mira cómo queda».
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium, Page } from "playwright";
import { servir } from "../cliente-torpe/detector.js";
import { fragmento } from "./visible.js";

const normal = (t: string) => t.replace(/\s+/g, " ").toLowerCase();

/** Elige la página que enseñar: donde sale el texto nuevo; si no sale, donde salía el viejo; si no, la portada.
 *  Si el texto sale en varias, gana la portada y luego la de dirección más corta. */
export function elegirPagina(antes: Map<string, string>, despues: Map<string, string>, cambios: { antes: any; despues: any }[]): string {
  const buscar = (paginas: Map<string, string>, texto: any) => {
    if (typeof texto !== "string" || fragmento(texto).length < 6) return [];
    const f = normal(fragmento(texto));
    return [...paginas.entries()].filter(([, t]) => normal(t).includes(f)).map(([p]) => p);
  };
  const mejor = (ps: string[]) => (ps.includes("index.html") ? "index.html" : [...ps].sort((a, b) => a.length - b.length)[0]);
  for (const c of cambios) {
    const nuevas = buscar(despues, c.despues);
    if (nuevas.length) return mejor(nuevas);
  }
  for (const c of cambios) {
    const viejas = buscar(antes, c.antes);
    if (viejas.length) return mejor(viejas);
  }
  return "index.html";
}

/**
 * Baja hasta el texto (el elemento más pequeño que lo contiene) y lo deja a un cuarto de la pantalla,
 * para que la captura enseñe el cambio y no la foto de portada. Devuelve si lo ha encontrado.
 */
export async function irAlTexto(page: Page, texto: string): Promise<boolean> {
  const f = normal(fragmento(texto));
  if (f.length < 6) return false;
  // va como texto: tsx añade ayudas al compilar funciones que el navegador no tiene (igual que en detector.ts)
  return (await page.evaluate(String.raw`((buscado) => {
    const normal = (t) => t.replace(/\s+/g, " ").toLowerCase();
    let mejor = null;
    for (const el of Array.from(document.body.querySelectorAll("*"))) {
      if (!normal(el.innerText || "").includes(buscado)) continue;
      if (!mejor || mejor.contains(el)) mejor = el; // el más pequeño (el más metido) que lo contiene
    }
    if (!mejor) return false;
    window.scrollTo(0, window.scrollY + mejor.getBoundingClientRect().top - window.innerHeight / 4);
    return true;
  })(${JSON.stringify(f)})`)) as boolean;
}

/** Captura del móvil (390 px de ancho) de una página de una web generada, bajando hasta el texto cambiado si se da. */
export async function capturasAntesDespues(webAntes: string, webDespues: string, pagina: string, salida: string, textos: { antes?: any; despues?: any } = {}): Promise<string[]> {
  mkdirSync(salida, { recursive: true });
  const navegador = await chromium.launch();
  const archivos: string[] = [];
  try {
    for (const [nombre, dir] of [["antes", webAntes], ["despues", webDespues]] as const) {
      const s = await servir(dir);
      try {
        // sin animaciones (como en el detector): si no, lo que aparece al bajar sale a medias o en blanco
        const page = await navegador.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
        await page.goto(`${s.url}/${pagina.replace(/index\.html$/, "")}`, { waitUntil: "load" });
        await page.waitForTimeout(500); // fuentes y fotos
        // en las dos capturas, el mismo sitio: donde está el texto nuevo (o el viejo, si el nuevo no sale)
        const t = nombre === "antes" ? textos.antes : textos.despues;
        if (typeof t === "string" && (await irAlTexto(page, t))) await page.waitForTimeout(300);
        const archivo = join(salida, `${nombre}.png`);
        await page.screenshot({ path: archivo, fullPage: false });
        archivos.push(archivo);
        await page.close();
      } finally {
        s.server.close();
      }
    }
  } finally {
    await navegador.close();
  }
  return archivos;
}
