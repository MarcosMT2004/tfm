// Herramienta «Carta e impresos con QR» (ronda 10, función 2): la pantalla. Lee la web de GitHub y no cambia nada.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { adivinarColumnas, type Columnas, type Lista, listasDelPanel, paraImprimir } from "../../carta/datos.js";
import { htmlDeLaCarta } from "../../carta/impreso.js";
import { bajarContenido, type CopiaDelContenido } from "../contenido-web.js";
import { leerBinario } from "../github.js";
import { pdfDelInforme } from "../informe-pdf.js";
import type { Web } from "../registro.js";
import { crudo, html, vacio, type Html } from "../vista.js";
import { firma } from "./firma.js";
import { elegirWeb, noSePudo, pantalla, sinWebs, webDe, webs } from "./herramientas.js";

const FOTOS = join("datos", "cache", "carta");
const COLUMNAS: [keyof Columnas, string][] = [["titulo", "Nombre"], ["precio", "Precio"], ["texto", "Descripción"], ["grupo", "Agrupar por"], ["foto", "Foto"]];

interface Pedido {
  w: Web & { repo: string };
  copia: CopiaDelContenido;
  listas: Lista[];
  l: Lista;
  col: Columnas;
}

async function leerPedido(v: Record<string, string>): Promise<Pedido | undefined> {
  const w = webDe(v.web);
  if (!w) return undefined;
  const copia = await bajarContenido(w.repo);
  const listas = listasDelPanel(copia.carpeta);
  // de entrada, la que tenga precios; si no hay, la más larga
  const l = listas.find((x) => x.id === v.lista) ?? listas.find((x) => adivinarColumnas(x).precio) ?? [...listas].sort((a, b) => b.filas.length - a.filas.length)[0];
  if (!l) return { w, copia, listas, l, col: {} };
  const adivinadas = adivinarColumnas(l);
  const vale = (k: string) => k === "" || k === "@grupo" || l.campos.some((c) => c.name === k);
  // si se cambia de lista, lo elegido para la otra no vale
  const elegidas = v.de === l.id ? Object.fromEntries(COLUMNAS.map(([k]) => [k, v[k] !== undefined && vale(v[k]) ? v[k] : k === "foto" ? "" : adivinadas[k]])) : { ...adivinadas, foto: "" };
  return { w, copia, listas, l, col: elegidas };
}

/** Las fotos, en pequeño (700 puntos de ancho): para imprimir en una ficha sobra y el PDF no pesa. */
async function fotosPequenas(p: Pedido): Promise<Map<string, string>> {
  const salida = new Map<string, string>();
  const rutas = p.col.foto ? [...new Set(paraImprimir(p.l, p.col).flatMap((g) => g.filas.flatMap((f) => f.foto ?? [])))].slice(0, 60) : [];
  if (!rutas.length) return salida;
  const enRepo = (r: string) => p.copia.archivos.find((a) => a.ruta === r.replace(/^\//, "") || a.ruta.endsWith(`/${r.replace(/^\//, "")}`));
  mkdirSync(FOTOS, { recursive: true });
  const faltan = rutas.flatMap((r) => enRepo(r) ?? []).filter((a) => !existsSync(join(FOTOS, `${a.sha}.jpg`)));
  if (faltan.length) {
    const { chromium } = await import("playwright");
    const navegador = await chromium.launch();
    try {
      const pagina = await navegador.newPage();
      for (let i = 0; i < faltan.length; i += 6)
        await Promise.all(
          faltan.slice(i, i + 6).map(async (a) => {
            const url = `data:image;base64,${(await leerBinario(p.w.repo, a.sha)).toString("base64")}`;
            const jpg = await pagina
              .evaluate(async (u) => {
                const f = new Image();
                f.src = u;
                await f.decode();
                const c = document.createElement("canvas");
                c.width = Math.min(700, f.naturalWidth);
                c.height = Math.round((f.naturalHeight * c.width) / f.naturalWidth);
                const x = c.getContext("2d")!;
                x.fillStyle = "#fff"; // un PNG transparente saldría negro
                x.fillRect(0, 0, c.width, c.height);
                x.drawImage(f, 0, 0, c.width, c.height);
                return c.toDataURL("image/jpeg", 0.82).split(",")[1];
              }, url)
              .catch(() => undefined); // un archivo que no es una foto: sale el hueco
            if (jpg) writeFileSync(join(FOTOS, `${a.sha}.jpg`), Buffer.from(jpg, "base64"));
          }),
        );
    } finally {
      await navegador.close();
    }
  }
  for (const r of rutas) {
    const a = enRepo(r);
    const f = a && join(FOTOS, `${a.sha}.jpg`);
    if (f && existsSync(f)) salida.set(r, `data:image/jpeg;base64,${readFileSync(f).toString("base64")}`);
  }
  return salida;
}

/** La hoja en HTML: es lo que enseña la vista previa y lo que se pasa a PDF. */
export async function impreso(v: Record<string, string>): Promise<string | undefined> {
  const p = await leerPedido(v);
  if (!p?.l) return undefined;
  const url = (v.url ?? p.w.url ?? "").trim();
  return htmlDeLaCarta({
    titulo: v.nombre?.trim() || p.w.nombre,
    frase: v.frase?.trim(),
    color: v.color ?? firma().color,
    papel: v.papel === "A5" ? "A5" : "A4",
    grupos: paraImprimir(p.l, p.col),
    url: /^https?:\/\/\S+$/i.test(url) ? url : undefined,
    fotos: await fotosPequenas(p),
  });
}

export async function pdfCarta(v: Record<string, string>): Promise<{ datos: Buffer; nombre: string } | undefined> {
  const hoja = await impreso(v);
  if (!hoja) return undefined;
  mkdirSync(FOTOS, { recursive: true });
  const f = join(FOTOS, `${Date.now()}.pdf`);
  await pdfDelInforme(hoja, f, { top: "0", bottom: "0", left: "0", right: "0" }, v.papel === "A5" ? "A5" : "A4");
  const datos = readFileSync(f);
  rmSync(f);
  return { datos, nombre: `carta-${webDe(v.web)!.id}.pdf` };
}

export async function paginaCarta(v: Record<string, string>): Promise<string> {
  const w = webDe(v.web);
  let cuerpo: Html = html``;
  if (w)
    try {
      const p = (await leerPedido(v))!;
      if (!p.l) cuerpo = vacio("Esta web no tiene ninguna lista", "En su panel no hay ningún apartado con varias cosas (platos, servicios, obras…).");
      else {
        const { l, col, listas } = p;
        const opciones = (k: keyof Columnas) => [["", k === "grupo" ? "Sin grupos" : k === "foto" ? "Sin fotos" : "No sale"], ...(k === "grupo" && l.filas[0]["@grupo"] ? [["@grupo", "Su apartado"]] : []), ...l.campos.filter((c) => (k === "foto" ? c.type === "image" : c.type !== "image")).map((c) => [c.name, (c.label ?? c.name).replace(/\s*\(.*$/, "")])];
        // la vista previa y el PDF salen de lo mismo que hay escrito en el formulario
        const consulta = new URLSearchParams({ web: w.id, lista: l.id, de: l.id, ...Object.fromEntries(COLUMNAS.map(([k]) => [k, col[k] ?? ""])), nombre: v.nombre ?? w.nombre, frase: v.frase ?? "", color: v.color ?? firma().color, papel: v.papel ?? "A4", url: v.url ?? w.url ?? "" });
        cuerpo = html`<div class="dos-columnas carta-pantalla">
          <form class="formulario" method="get" action="/herramientas/carta" data-vista="/herramientas/carta/vista">
            <input type="hidden" name="web" value="${w.id}"><input type="hidden" name="de" value="${l.id}">
            <div class="campo"><label for="lista">Qué se imprime</label><select id="lista" name="lista" data-recarga>${listas.map((x) => html`<option value="${x.id}"${crudo(x.id === l.id ? " selected" : "")}>${x.etiqueta} (${x.filas.length})</option>`)}</select></div>
            <div class="campo-doble"><div class="campo"><label for="nombre">Título</label><input type="text" id="nombre" name="nombre" value="${v.nombre ?? w.nombre}" maxlength="60"></div>
            <div class="campo"><label for="frase">Frase de debajo</label><input type="text" id="frase" name="frase" value="${v.frase ?? ""}" maxlength="120" placeholder="Cocina de siempre"></div></div>
            <div class="columnas-carta">${COLUMNAS.filter(([k]) => opciones(k).length > 1).map(([k, t]) => html`<div class="campo"><label for="c-${k}">${t}</label><select id="c-${k}" name="${k}">${opciones(k).map(([valor, texto]) => html`<option value="${valor}"${crudo((col[k] ?? "") === valor ? " selected" : "")}>${texto}</option>`)}</select></div>`)}
              <div class="campo"><label for="papel">Papel</label><select id="papel" name="papel"><option>A4</option><option${crudo(v.papel === "A5" ? " selected" : "")}>A5</option></select></div>
              <div class="campo"><label for="color">Color</label><input type="color" id="color" name="color" value="${v.color ?? firma().color}"></div></div>
            <div class="campo"><label for="url">A dónde lleva el QR</label><input type="text" inputmode="url" id="url" name="url" value="${v.url ?? w.url ?? ""}" placeholder="https://…"><div class="ayuda">Mejor la página de la carta que la portada. Vacío, sin QR.</div></div>
            <div><button class="boton boton-principal" type="submit" formaction="/herramientas/carta/carta.pdf" data-descarga>Descargar el PDF</button></div>
          </form>
          <div class="hoja-previa"><iframe title="Vista previa" src="/herramientas/carta/vista?${consulta.toString()}" sandbox></iframe></div>
        </div>`;
      }
    } catch (e) {
      cuerpo = noSePudo("No se ha podido leer la web", e, "/herramientas");
    }
  return pantalla("Carta e impresos con QR", "Lo que hay en el panel, listo para imprimir: la carta, los servicios o un catálogo con fotos. Si cambia un precio, lo vuelves a sacar.", webs().length ? html`${elegirWeb("/herramientas/carta", w)}${cuerpo}` : sinWebs());
}
