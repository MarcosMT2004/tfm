// Pantalla «Así quedaría tu web» (ronda 14, función 1). Se escribe el nombre de un negocio, se sueltan unas fotos y sale
// la portada de su web. Se manda como imagen o como archivo y, si dice que sí, se convierte en su web de verdad.
// Todo se guarda en datos/maquetas/, que no se sube: lleva nombres y fotos de negocios.
import { createHash } from "node:crypto";
import { guardarJson } from "../guardar.js";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { crearDesdeMaqueta, htmlDeLaMaqueta, maquetaDe, NOMBRES_ESTILO, SECTORES } from "../../maqueta/maqueta.js";
import { colores } from "../../../plantillas/web-nueva/diseno.mjs";
import { idDe } from "../../nueva-web.js";
import { DIBUJOS_ESTADO } from "../iconos.js";
import { bloque, crudo, html, inicial } from "../vista.js";
import { pantalla } from "./comun.js";

type Datos = Record<string, string>;
const RUTA = "/herramientas/maqueta";
const CARPETA = () => process.env.MAQUETAS ?? join("datos", "maquetas");
const CAMPOS = ["nombre", "sector", "lugar", "color", "estilo", "frase", "presentacion", "servicios", "direccion", "horario", "telefono", "whatsapp", "instagram", "fotos"];

const archivoFoto = (id: string) => join(CARPETA(), "fotos", `${id}.jpg`);
const fotosDe = (v: Datos) => (v.fotos ?? "").split(",").filter((id) => /^[0-9a-f]{16}$/.test(id) && existsSync(archivoFoto(id))).slice(0, 6);

/** Guarda una foto (ya reducida por el navegador) y devuelve su nombre. Solo JPEG, que es lo que manda la pantalla. */
export function guardarFoto(v: Datos): { id: string } | undefined {
  const datos = Buffer.from((v.foto ?? "").replace(/^data:image\/jpeg;base64,/, ""), "base64");
  if (datos[0] !== 0xff || datos[1] !== 0xd8) return undefined;
  const id = createHash("sha256").update(datos).digest("hex").slice(0, 16);
  mkdirSync(join(CARPETA(), "fotos"), { recursive: true });
  writeFileSync(archivoFoto(id), datos);
  return { id };
}
export const fotoMaqueta = (id: string) => (existsSync(archivoFoto(id)) ? readFileSync(archivoFoto(id)) : undefined);

/** Las maquetas hechas, la última primero. */
function guardadas(): { id: string; v: Datos; cuando: string }[] {
  if (!existsSync(CARPETA())) return [];
  return readdirSync(CARPETA()).filter((f) => f.endsWith(".json")).map((f) => ({ id: f.slice(0, -5), ...JSON.parse(readFileSync(join(CARPETA(), f), "utf-8")) })).sort((a, b) => b.cuando.localeCompare(a.cuando));
}
function guardar(v: Datos): string {
  const id = idDe(v.nombre ?? "") || "sin-nombre";
  guardarJson(join(CARPETA(), `${id}.json`), { cuando: new Date().toISOString(), v: Object.fromEntries(CAMPOS.filter((k) => v[k]).map((k) => [k, v[k]])) });
  return id;
}

export const vistaMaqueta = (v: Datos): string => htmlDeLaMaqueta(maquetaDe(v, fotosDe(v).map((id) => `${RUTA}/foto/${id}.jpg`)));
/** Con las fotos dentro: así viaja entera en un archivo. */
const suelta = (v: Datos) => htmlDeLaMaqueta(maquetaDe(v, fotosDe(v).map((id) => `data:image/jpeg;base64,${readFileSync(archivoFoto(id)).toString("base64")}`)));

export const archivoMaqueta = (v: Datos) => ({ datos: Buffer.from(suelta(v)), nombre: `${guardar(v)}.html` });

/** Una imagen para mandar: la web en un ordenador y en un móvil, sobre el color del negocio. */
export async function imagenMaqueta(v: Datos): Promise<{ datos: Buffer; nombre: string }> {
  const id = guardar(v), pagina = suelta(v);
  const { chromium } = await import("playwright");
  const navegador = await chromium.launch();
  try {
    const captura = async (width: number, height: number, deviceScaleFactor: number) => {
      const p = await navegador.newPage({ viewport: { width, height }, deviceScaleFactor });
      await p.setContent(pagina, { waitUntil: "load" });
      return `data:image/jpeg;base64,${(await p.screenshot({ type: "jpeg", quality: 90 })).toString("base64")}`;
    };
    const [grande, movil] = await Promise.all([captura(1360, 900, 1), captura(390, 800, 1.2)]);
    const p = await navegador.newPage({ viewport: { width: 1600, height: 1130 } });
    // el fondo, más claro que el color del negocio: la maqueta es del mismo color y se perdería encima
    await p.setContent(`<style>body{margin:0;height:1130px;position:relative;background:color-mix(in srgb, ${colores(v.color).marca} 22%, #fff)}img{position:absolute;display:block;box-shadow:0 18px 50px #0003}.g{left:70px;top:80px;width:1330px;border-radius:12px}.m{right:70px;bottom:70px;width:330px;border-radius:38px;border:9px solid #16150f}</style><img class="g" src="${grande}"><img class="m" src="${movil}">`, { waitUntil: "load" });
    return { datos: await p.screenshot({ type: "jpeg", quality: 90 }), nombre: `${id}.jpg` };
  } finally {
    await navegador.close();
  }
}

/** «Ha dicho que sí»: crea su web en una carpeta al lado del TFM, con panel y Guardián. */
export function convertirMaqueta(v: Datos): string {
  const nombre = (v.nombre ?? "").trim(), id = idDe(nombre);
  if (!id) return paginaMaqueta(v, "Ponle el nombre del negocio antes de convertirla");
  guardar(v);
  const carpeta = resolve(process.env.WEBS_NUEVAS ?? "..", `web-${id}`);
  if (existsSync(carpeta)) return paginaMaqueta(v, `Ya hay una carpeta ${carpeta}. No se ha tocado: si quieres empezar de nuevo, bórrala o cámbiale el nombre`);
  try {
    crearDesdeMaqueta(maquetaDe(v, fotosDe(v)), fotosDe(v).map((f) => readFileSync(archivoFoto(f))), carpeta);
  } catch (e) {
    return paginaMaqueta(v, (e as Error).message);
  }
  return pantalla(
    "Así quedaría tu web",
    "",
    html`${bloque("bien", `<svg viewBox="0 0 16 16" fill="currentColor">${DIBUJOS_ESTADO.bien}</svg>`, `La web de ${nombre} ya existe`, "Con su panel, sus límites y el Guardián puestos. Todavía no está en internet.")}
      <h2>Lo que queda</h2>
      <ol class="pasos-maqueta"><li><strong>Súbela a GitHub.</strong> Está en <code>${carpeta}</code>. El archivo LEEME.md de dentro explica los pasos, uno a uno.</li><li><strong>Publícala en Cloudflare.</strong> También está en LEEME.md, con lo que falta para que salga su foto al mandarla por WhatsApp.</li><li><strong>Ponle las páginas legales.</strong> Se descargan de <a href="/herramientas/legal">Páginas legales</a> y se dejan en su carpeta <code>legal</code>.</li><li><strong>Añádela a la app.</strong> Ahí salen, uno a uno, los pasos que quedan: el panel, el correo al cliente y la prueba.</li></ol>
      <p class="acciones-herramienta"><a class="boton boton-principal" href="/anadir">Añadirla a la app</a> <a class="boton" href="/herramientas/material?${new URLSearchParams({ cliente: nombre }).toString()}">Pedirle el material</a> <a class="boton" href="${RUTA}?ver=${id}">Volver a la maqueta</a></p>`,
  );
}

export function borrarMaqueta(id: string): string {
  const era = guardadas().find((m) => m.id === id);
  if (era) {
    rmSync(join(CARPETA(), `${id}.json`));
    // sus fotos también, salvo las que use otra maqueta
    const enUso = new Set(guardadas().flatMap((m) => fotosDe(m.v)));
    for (const f of fotosDe(era.v)) if (!enUso.has(f)) rmSync(archivoFoto(f));
  }
  return RUTA;
}

export function paginaMaqueta(de: Datos = {}, error = ""): string {
  const todas = guardadas();
  // desde la ficha de un cliente se abre la que ya se le hizo, si la hay
  const abierta = todas.find((m) => m.id === (de.ver ?? (de.cliente && idDe(de.cliente))))?.v;
  const v: Datos = { sector: "bar", ...abierta, ...(de.cliente ? { nombre: de.cliente } : {}), ...Object.fromEntries(CAMPOS.filter((k) => de[k]).map((k) => [k, de[k]])) };
  const s = SECTORES[v.sector] ?? SECTORES.otro;
  v.estilo ||= s.estilo;
  v.color ||= s.color;
  const fotos = fotosDe(v);
  const campo = (k: string, t: string, ejemplo = "", max = 60) => html`<div class="campo"><label for="${k}">${t}</label><input type="text" id="${k}" name="${k}" value="${v[k] ?? ""}" maxlength="${max}" placeholder="${ejemplo}" autocomplete="off"></div>`;
  const largo = (k: string, t: string, ejemplo: string, filas: number, max: number) => html`<div class="campo"><label for="${k}">${t}</label><textarea id="${k}" name="${k}" rows="${filas}" maxlength="${max}" placeholder="${ejemplo}">${v[k] ?? ""}</textarea></div>`;
  const q = new URLSearchParams(Object.entries(v).filter(([k, x]) => CAMPOS.includes(k) && x)).toString();
  return pantalla(
    "Así quedaría tu web",
    "Enséñale a un negocio su web antes de que diga que sí. Con el nombre ya sale; con sus fotos, convence.",
    html`<div class="maqueta">
      <form class="formulario" method="post" action="${RUTA}/imagen" data-vista="${RUTA}/vista" data-maqueta>
        ${error ? html`<p class="error" role="alert">${error}.</p>` : ""}
        ${campo("nombre", "Nombre del negocio", "Casa Remedios", 40)}
        <div class="columnas-carta"><div class="campo"><label for="sector">A qué se dedica</label><select id="sector" name="sector">${Object.entries(SECTORES).map(([k, x]) => html`<option value="${k}" data-estilo="${x.estilo}" data-color="${x.color}"${crudo(k === v.sector ? " selected" : "")}>${x.nombre}</option>`)}</select></div>${campo("lugar", "Pueblo", "Segorbe", 40)}</div>
        <div class="campo"><span class="rotulo-fotos" id="rotulo-fotos">Fotos</span><label class="soltar"><input type="file" accept="image/*" multiple aria-labelledby="rotulo-fotos"><span>Suéltalas aquí o pulsa para elegirlas. La primera es la portada.</span></label><input type="hidden" name="fotos" value="${fotos.join(",")}"><ul class="fotos-maqueta">${fotos.map((f) => html`<li><button type="button" data-foto="${f}" aria-label="Quitar esta foto"><img src="${RUTA}/foto/${f}.jpg" alt=""></button></li>`)}</ul></div>
        <fieldset class="estilos-maqueta"><legend>Estilo</legend>${Object.entries(NOMBRES_ESTILO).map(([k, t]) => html`<label class="de-${k}"><input type="radio" name="estilo" value="${k}"${crudo(k === v.estilo ? " checked" : "")}><span>${t}</span></label>`)}<label class="color-maqueta"><span>Color</span><input type="color" name="color" value="${v.color}"></label></fieldset>
        <details${crudo(["frase", "presentacion", "servicios", "direccion", "horario", "telefono", "instagram"].some((k) => v[k]) ? " open" : "")}><summary>Sus textos, si los tienes</summary><div class="mas-maqueta">
          ${campo("frase", "Frase de la portada", "Bar en Segorbe", 90)}
          ${largo("presentacion", "Presentación", s.presentacion, 3, 600)}
          ${largo("servicios", "Servicios o carta: uno por línea, con el precio detrás. Puedes pegarla entera, con sus apartados", s.servicios.slice(0, 3).map((x) => x.filter(Boolean).join(", ")).join("\n"), 8, 5000)}
          <div class="columnas-carta">${campo("telefono", "Teléfono", "", 20)}${campo("direccion", "Dirección", "Calle Mayor, 4", 120)}</div>
          <label class="casilla"><input type="checkbox" name="whatsapp" value="si"${crudo(v.whatsapp ? " checked" : "")}><span>El botón abre su WhatsApp, en vez de llamar</span></label>
          ${campo("instagram", "Instagram", "@casaremedios", 80)}
          ${largo("horario", "Horario", "De martes a domingo, 9:00 a 23:00", 2, 200)}
        </div></details>
        <div class="acciones-maqueta"><button class="boton boton-principal" type="submit" data-descarga>Descargar la imagen</button><button class="boton" type="submit" formaction="${RUTA}/archivo" data-descarga>Descargar la web en un archivo</button></div>
        <div class="si-maqueta"><div><strong>¿Ha dicho que sí?</strong><p>Esta misma maqueta pasa a ser su web, con panel y Guardián.</p></div><button class="boton" type="submit" formaction="${RUTA}/convertir">Convertirla en su web</button></div>
      </form>
      <div class="previas-maqueta"><div class="hoja-previa previa-pc"><iframe title="Cómo se ve en un ordenador" src="${RUTA}/vista?${q}" sandbox></iframe></div><div class="hoja-previa previa-movil"><iframe title="Cómo se ve en un móvil" src="${RUTA}/vista?${q}" sandbox></iframe></div></div>
    </div>
    ${todas.length ? html`<h2>Las que has hecho</h2><ul class="maquetas">${todas.map((m) => html`<li>${inicial(m.v.nombre?.trim() || "?")}<a href="${RUTA}?ver=${m.id}">${m.v.nombre?.trim() || "Sin nombre"}</a><span>${(SECTORES[m.v.sector] ?? SECTORES.otro).nombre}</span><form method="post" action="${RUTA}/${m.id}/borrar"><button class="boton boton-texto" type="submit" aria-label="Borrar la maqueta de ${m.v.nombre ?? "sin nombre"}">Borrar</button></form></li>`)}</ul>` : ""}`,
  );
}
