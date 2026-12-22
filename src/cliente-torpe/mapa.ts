// Idea 1 (segunda ronda): mapa «qué campo sale dónde» y manual del panel para el cliente.
// Cada campo del panel recibe una marca («Il muro Mk12»; en las fotos, una copia llamada mapa-mk12.jpg).
// Se genera la web, se abre cada página en el navegador y se busca dónde sale cada marca. Con eso se hace,
// para cada web que se entrega, una guía con una captura por campo con la zona señalada, qué es y su límite.
// No hay que tocar el código de la web (los editores visuales lo hacen marcando la web a mano).
//
//   npx tsx src/cliente-torpe/mapa.ts --web webs/victorcorts.json --copia webs-de-prueba/victorcorts-actual-d2e78eb
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { basename, extname, join, resolve } from "node:path";
import YAML from "yaml";
import { chromium } from "playwright";
import { leerConfig } from "./config.js";
import { construir, servir } from "./detector.js";
import { cambiarDatos } from "./mutaciones.js";
import { Campo, CampoPanel, leerPanel, rutaTexto } from "./panel.js";
import type { Estilo } from "./css.js";
import { archivoDelPanel } from "./panel.js";

// ---------- Partes sin navegador (con pruebas) ----------

const lista = (d: CampoPanel) => !!d.list;

/** El tipo de campo en palabras normales. */
export function queEs(d: CampoPanel): string {
  const tipos: Record<string, [string, string]> = {
    string: ["Texto corto", "Varios textos cortos"],
    text: ["Texto largo", "Varios textos largos"],
    "rich-text": ["Texto con formato (negritas, enlaces…)", "Varios textos con formato"],
    image: ["Foto", "Varias fotos"],
    file: ["Archivo (PDF…)", "Varios archivos"],
    select: ["Elegir de una lista", "Elegir varios de una lista"],
    number: ["Número", "Varios números"],
    boolean: ["Sí o no", "Sí o no"],
    date: ["Fecha", "Varias fechas"],
    reference: ["Enlace a otra entrada", "Enlaces a otras entradas"],
    object: ["Bloque de campos", "Lista de bloques (se pueden añadir y quitar)"],
  };
  return (tipos[d.type] ?? [d.type, d.type])[lista(d) ? 1 : 0];
}

/** El límite del campo, como se lo diría al cliente («obligatorio · como mucho 48 letras»). */
export function limiteEnPalabras(d: CampoPanel): string {
  const o = d.options ?? {};
  const partes: string[] = [];
  if (d.required) partes.push("obligatorio");
  if (o.minlength !== undefined && o.maxlength !== undefined) partes.push(`entre ${o.minlength} y ${o.maxlength} letras`);
  else if (o.maxlength !== undefined) partes.push(`como mucho ${o.maxlength} letras`);
  else if (o.minlength !== undefined) partes.push(`al menos ${o.minlength} letras`);
  if (d.type === "number" && o.min !== undefined && o.max !== undefined) partes.push(`un número entre ${o.min} y ${o.max}`);
  else if (d.type === "number" && o.min !== undefined) partes.push(`un número de ${o.min} o más`);
  else if (d.type === "number" && o.max !== undefined) partes.push(`un número de ${o.max} o menos`);
  if (o.maxsize !== undefined) partes.push(`la foto puede pesar hasta ${o.maxsize}`);
  if (o.values?.length) partes.push(`una de estas: ${o.values.map((v) => (typeof v === "string" ? v : v.value)).join(", ")}`);
  if (typeof d.list === "object" && d.list.max !== undefined) partes.push(`hasta ${d.list.max}`);
  return partes.join(" · ");
}

/** Números de las marcas «Mk12» que salen en un texto (sin repetir, en orden). */
export function marcasEnTexto(t: string): number[] {
  return [...new Set([...t.matchAll(/(?<![\w])Mk(\d+)(?![\w])/g)].map((m) => Number(m[1])))].sort((a, b) => a - b);
}

export interface FichaCampo {
  etiqueta: string;
  que: string;
  limite: string;
  donde: { pagina: string; captura?: string }[];
  escondido?: boolean; // está en la página pero no se ve (texto alternativo, para Google, al pasar el ratón…)
}

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** La guía para el cliente: una sección por apartado del panel y una ficha por campo. */
export function manualHtml(web: string, secciones: { seccion: string; campos: FichaCampo[] }[]): string {
  const ficha = (c: FichaCampo) => `<article class="ficha">
  <h3>${esc(c.etiqueta)}</h3>
  <p class="que">${esc(c.que)}${c.limite ? ` · <span class="limite">${esc(c.limite)}</span>` : ""}</p>
  ${c.donde.length ? `<p class="donde">Sale en: ${c.donde.map((d) => esc(d.pagina)).join(", ")}</p>${c.donde.filter((d) => d.captura).slice(0, 1).map((d) => `<img src="${esc(d.captura!)}" alt="Dónde sale «${esc(c.etiqueta)}» en ${esc(d.pagina)}" loading="lazy">`).join("")}` : c.escondido ? `<p class="donde nada">Está en la página, pero no se ve a simple vista: sale al pasar el ratón o al abrir una foto, o lo leen Google y los lectores de pantalla (personas ciegas).</p>` : `<p class="donde nada">No se ve en la web (es un dato interno o solo sale en algunos casos).</p>`}
</article>`;
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Guía del panel · ${esc(web)}</title>
<style>
  body { font-family: "IBM Plex Sans", system-ui, sans-serif; max-width: 860px; margin: 0 auto; padding: 32px 20px 64px; color: #1d1d1b; line-height: 1.5; }
  header { border-bottom: 4px solid #00463c; margin-bottom: 24px; }
  h1 { font-size: 28px; margin: 0 0 8px; }
  h2 { font-size: 22px; margin: 40px 0 12px; color: #00463c; }
  h3 { font-size: 17px; margin: 0 0 4px; }
  .ficha { border: 1px solid #ddd; border-radius: 8px; padding: 16px; margin: 12px 0; }
  .que { margin: 0; color: #555; }
  .limite { color: #00463c; font-weight: 600; }
  .donde { margin: 8px 0; font-size: 14px; }
  .nada { color: #888; }
  img { max-width: 100%; border: 1px solid #ddd; border-radius: 6px; }
</style>
</head>
<body>
<header><h1>Guía del panel de tu web</h1><p>${esc(web)} · Qué cambia cada campo del panel y dónde sale en la web. La zona marcada en verde es la que cambias.</p></header>
${secciones.map((s) => `<section>\n<h2>${esc(s.seccion)}</h2>\n${s.campos.map(ficha).join("\n")}\n</section>`).join("\n")}
</body>
</html>
`;
}

// ---------- Programa: marcar, generar y buscar en el navegador ----------

const TEXTOS = ["string", "text", "rich-text"];

/** «Series › Obras › Título»: las etiquetas del panel desde el apartado hasta el campo. */
function etiquetaDe(panel: any, c: Campo): { seccion: string; etiqueta: string } {
  const entrada = panel.content[c.defRuta.entrada];
  let defs: CampoPanel[] = entrada.fields ?? [];
  const partes: string[] = [];
  for (const n of c.defRuta.nombres) {
    const d = defs.find((x) => x.name === n);
    partes.push(d?.label ?? n);
    defs = d?.fields ?? [];
  }
  return { seccion: entrada.label ?? entrada.name, etiqueta: partes.join(" › ") };
}

// Se manda al navegador como texto. Busca las marcas en textos y en fotos (src y srcset), quita las marcas
// para que la página se vea como la de verdad y entonces mide dónde está cada elemento. Solo cuenta lo que
// se ve: un texto con opacidad 0 (sale al pasar el ratón) o escondido no vale para la captura.
const BUSCAR = String.raw`(() => {
  const pares = [];
  const anda = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = anda.nextNode())) for (const m of n.textContent.matchAll(/(?<![\w])Mk(\d+)(?![\w])/gi)) if (n.parentElement) pares.push([Number(m[1]), n.parentElement]);
  for (const img of document.querySelectorAll("img, source")) {
    const src = (img.getAttribute("src") || "") + " " + (img.getAttribute("srcset") || "") + " " + (img.currentSrc || "");
    for (const m of src.matchAll(/mapa-mk(\d+)[.\-_]/g)) {
      const el = img.tagName === "SOURCE" ? img.parentElement && img.parentElement.querySelector("img") : img;
      if (el) pares.push([Number(m[1]), el]);
    }
  }
  const anda2 = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while ((n = anda2.nextNode())) n.textContent = n.textContent.replace(/\s?(?<![\w])Mk\d+(?![\w])/gi, "");
  const seVe = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    for (let a = el; a && a !== document.documentElement; a = a.parentElement) {
      const st = getComputedStyle(a);
      if (st.display === "none" || st.visibility === "hidden" || Number(st.opacity) < 0.1) return false;
    }
    return true;
  };
  window.__mapa = { seVe, els: [] };
  return pares.filter(([, el]) => seVe(el)).map(([marca, el]) => {
    const r = el.getBoundingClientRect();
    window.__mapa.els.push(el);
    // el estilo que decide si aguanta contenido raro (lo usa css.ts)
    const st = getComputedStyle(el);
    const padre = el.parentElement ? getComputedStyle(el.parentElement).display : "";
    // ¿el alto y el ancho los manda el CSS? Se prueba a dejarlos en «auto» y se mira si cambian
    let altoFijo = false, anchoFijo = false;
    if (el.tagName === "IMG") {
      const b = el.getBoundingClientRect(), h = el.style.height, w = el.style.width;
      el.style.height = "auto"; altoFijo = Math.abs(el.getBoundingClientRect().height - b.height) > 2; el.style.height = h;
      el.style.width = "auto"; anchoFijo = Math.abs(el.getBoundingClientRect().width - b.width) > 2; el.style.width = w;
    }
    const estilo = { tag: el.tagName.toLowerCase(), overflowWrap: st.overflowWrap, wordBreak: st.wordBreak, whiteSpace: st.whiteSpace, textOverflow: st.textOverflow, enFlex: /flex|grid/.test(padre) || /flex|grid/.test(st.display), objectFit: st.objectFit, aspectRatio: st.aspectRatio, altoFijo, anchoFijo, ratioFoto: el.naturalHeight ? el.naturalWidth / el.naturalHeight : undefined };
    return { marca, i: window.__mapa.els.length - 1, estilo, caja: { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height } };
  });
})()`;

function paginas(dir: string, base = dir): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const r = join(dir, e.name);
    if (e.isDirectory()) return ["node_modules", ".git", "build", "datos", "src", "img", "_astro"].includes(e.name) || e.name.startsWith(".") ? [] : paginas(r, base);
    return e.name.endsWith(".html") && e.name !== "404.html" ? [r.slice(base.length + 1)] : [];
  });
}

async function main() {
  const arg = (n: string) => (process.argv.includes(`--${n}`) ? process.argv[process.argv.indexOf(`--${n}`) + 1] : undefined);
  const cfg = leerConfig(arg("web")!);
  const copia = resolve(arg("copia")!);
  const nombre = basename(copia);
  const salidaManual = resolve(arg("salida") ?? `resultados/manual/${nombre}`);
  const dir = resolve("resultados/tmp/mapa", nombre);
  rmSync(dir, { recursive: true, force: true });
  cpSync(copia, dir, { recursive: true, verbatimSymlinks: true, filter: (s) => !s.includes("node_modules") });
  if (existsSync(join(copia, "node_modules"))) symlinkSync(join(copia, "node_modules"), join(dir, "node_modules"));
  const panelYaml = archivoDelPanel(join(copia, cfg.panel));
  const { campos } = leerPanel(copia, cfg.panel);
  const t0 = Date.now();

  // 1. Marcas: textos y fotos que tengan algo puesto
  const marcables = campos.map((c, n) => ({ c, n })).filter(({ c }) => TEXTOS.includes(c.def.type) || c.def.type === "image");
  const ponerMarca = (c: Campo, n: number) => {
    cambiarDatos(dir, c.archivo, c.formato, c.ruta, (v) => {
      if (c.def.type !== "image") return Array.isArray(v) ? v.map((x) => `${x} Mk${n}`) : typeof v === "string" && v.trim() ? `${v.trim()} Mk${n}` : `Mk${n}`;
      const actual = Array.isArray(v) ? v[0] : v;
      if (typeof actual !== "string" || !actual) return v;
      // la foto: una copia con otro nombre, en la misma carpeta, y el campo apuntando a la copia
      const archivo = [join(c.medio.input, actual.replace(c.medio.output, "").replace(/^\//, "")), actual.replace(/^\//, ""), join(c.medio.input, basename(actual))].find((r) => existsSync(join(dir, r)));
      if (!archivo) return v;
      const nuevo = `mapa-mk${n}${extname(archivo)}`;
      copyFileSync(join(dir, archivo), join(dir, archivo.replace(basename(archivo), nuevo)));
      const valor = actual.replace(basename(actual), nuevo);
      return Array.isArray(v) ? [valor, ...v.slice(1)] : valor;
    });
  };
  const originales = new Map(campos.map((c) => [c.archivo, readFileSync(join(copia, c.archivo))]));
  const restaurar = () => originales.forEach((b, a) => writeFileSync(join(dir, a), b));

  // 2. Por apartados del panel: se marcan juntos; si la web no se genera, uno a uno
  const encontrados = new Map<number, { pagina: string; caja: any }[]>();
  const enHtml = new Set<number>();
  const estilos = new Map<number, Estilo>(); // el primer sitio donde se ve cada campo
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, reducedMotion: "reduce" });
  rmSync(salidaManual, { recursive: true, force: true }); // sin capturas viejas de otra pasada
  mkdirSync(salidaManual, { recursive: true });
  const capturas = new Map<number, { pagina: string; captura: string }>();
  let generaciones = 0, sinGenerar = 0;
  const probarGrupo = async (grupo: typeof marcables): Promise<boolean> => {
    restaurar();
    for (const { c, n } of grupo) ponerMarca(c, n);
    if (cfg.salida !== ".") rmSync(join(dir, cfg.salida), { recursive: true, force: true });
    const b = await construir(dir, cfg.construir);
    generaciones++;
    if (!b.ok) return false;
    // marcas que están en el código de las páginas (aunque luego no se vean)
    for (const p of paginas(join(dir, cfg.salida))) for (const m of readFileSync(join(dir, cfg.salida, p), "utf-8").matchAll(/(?<![\w])(?:Mk|mapa-mk)(\d+)(?![\d])/gi)) enHtml.add(Number(m[1]));
    const { server, url } = await servir(join(dir, cfg.salida));
    try {
      for (const p of paginas(join(dir, cfg.salida))) {
        const page = await ctx.newPage();
        try {
          await page.goto(`${url}/${p}`, { waitUntil: "load", timeout: 30_000 });
          // fotos «lazy» y textos que aparecen al bajar: se cargan todas y se recorre la página entera
          await page.evaluate(`(async () => { document.querySelectorAll("img[loading=lazy]").forEach((i) => (i.loading = "eager")); for (let y = 0; y < document.documentElement.scrollHeight; y += 400) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 150)); } scrollTo(0, 0); })()`);
          await page.waitForLoadState("networkidle").catch(() => {});
          // las animaciones de entrada se dan por terminadas (si no, algunos títulos salen en blanco)
          await page.addStyleTag({ content: "*, *::before, *::after { transition: none !important; animation-duration: 0s !important; animation-delay: 0s !important; }" });
          const res: { marca: number; i: number; caja: any; estilo: Estilo }[] = await page.evaluate(BUSCAR);
          for (const r of res) if (!estilos.has(r.marca)) estilos.set(r.marca, r.estilo);
          for (const r of res) {
            if (!encontrados.has(r.marca)) encontrados.set(r.marca, []);
            if (!encontrados.get(r.marca)!.some((e) => e.pagina === p)) encontrados.get(r.marca)!.push({ pagina: p, caja: r.caja });
          }
          // una captura por campo: la primera vez que sale, con la zona señalada
          for (const r of res) {
            if (capturas.has(r.marca)) continue;
            const k = r.caja;
            await page.evaluate(`(() => { const d = document.createElement("div"); d.id = "mapa-zona"; Object.assign(d.style, { position: "absolute", left: "${k.x - 6}px", top: "${k.y - 6}px", width: "${k.w + 12}px", height: "${k.h + 12}px", border: "4px solid #00a37a", borderRadius: "6px", zIndex: 2147483647, pointerEvents: "none" }); document.body.appendChild(d); })()`);
            // se lleva la zona a la pantalla y se captura lo que se ve (sin «página entera»: al estirar la
            // ventana, algunas webs rehacen las animaciones de entrada y los textos salen en blanco)
            await page.evaluate(`scrollTo(0, ${Math.max(0, k.y - 150)})`);
            await page.waitForTimeout(700);
            const arriba = (await page.evaluate("scrollY")) as number;
            // ¿se ve de verdad en este momento? (algunas webs esconden los títulos hasta una animación)
            const seVeAhora = await page.evaluate(`(() => { const el = window.__mapa.els[${r.i}]; return el.tagName === "IMG" || [el, ...el.querySelectorAll("*")].some((x) => x.textContent.trim() && window.__mapa.seVe(x) && [...x.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())); })()`);
            if (!seVeAhora) {
              await page.evaluate(`document.getElementById("mapa-zona")?.remove()`);
              continue;
            }
            const captura = `campo-${r.marca}.jpg`;
            await page.screenshot({ path: join(salidaManual, captura), type: "jpeg", quality: 80, clip: { x: 0, y: Math.min(400, Math.max(0, k.y - 150 - arriba)), width: 1366, height: 500 } });
            await page.evaluate(`document.getElementById("mapa-zona")?.remove()`);
            capturas.set(r.marca, { pagina: p, captura });
          }
        } catch {
          /* página que no carga: se sigue con las demás */
        } finally {
          await page.close();
        }
      }
    } finally {
      server.close();
    }
    return true;
  };
  const grupos = new Map<number, typeof marcables>();
  for (const m of marcables) grupos.set(m.c.defRuta.entrada, [...(grupos.get(m.c.defRuta.entrada) ?? []), m]);
  for (const g of grupos.values()) {
    if (await probarGrupo(g)) continue;
    for (const m of g) if (!(await probarGrupo([m]))) sinGenerar++;
  }
  await browser.close();
  restaurar();

  // 3. Mapa y manual
  const mapa = campos.map((c, n) => {
    const { seccion, etiqueta } = etiquetaDe(panelYaml, c);
    return { n, campo: rutaTexto(c), seccion, etiqueta, tipo: c.def.type, marcado: marcables.some((m) => m.n === n), paginas: (encontrados.get(n) ?? []).map((e) => e.pagina), captura: capturas.get(n)?.captura, estilo: estilos.get(n) };
  });
  const secciones: { seccion: string; campos: FichaCampo[] }[] = [];
  for (const m of mapa) {
    const c = campos[m.n];
    if (c.def.type === "object") continue; // los bloques no se ven: se ven sus campos
    let s = secciones.find((x) => x.seccion === m.seccion);
    if (!s) secciones.push((s = { seccion: m.seccion, campos: [] }));
    s.campos.push({ etiqueta: m.etiqueta, que: queEs(c.def), limite: limiteEnPalabras(c.def), donde: m.paginas.map((p) => ({ pagina: p, captura: p === capturas.get(m.n)?.pagina ? m.captura : undefined })), escondido: !m.paginas.length && enHtml.has(m.n) });
  }
  writeFileSync(join(salidaManual, "index.html"), manualHtml(cfg.nombre, secciones));
  writeFileSync(join(salidaManual, "secciones.json"), JSON.stringify(secciones, null, 2)); // para la guía en PDF (src/entrega)
  const marcados = mapa.filter((m) => m.marcado);
  const resumen = { web: cfg.nombre, campos: campos.length, marcados: marcados.length, seVen: marcados.filter((m) => m.paginas.length).length, escondidos: marcados.filter((m) => !m.paginas.length && enHtml.has(m.n)).length, noSeVen: marcados.filter((m) => !m.paginas.length).map((m) => m.campo), generaciones, sinGenerar, minutos: +((Date.now() - t0) / 60000).toFixed(1) };
  writeFileSync(join(salidaManual, "mapa.json"), JSON.stringify({ ...resumen, mapa }, null, 2));
  console.log(JSON.stringify(resumen, null, 1));
}

if (process.argv[1]?.endsWith("mapa.ts")) main().catch((e) => { console.error(e); process.exit(1); });
