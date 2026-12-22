// Herramienta «Páginas legales» (ronda 10, función 3): la pantalla. Los datos del negocio se quedan en este
// ordenador (datos/legales.json, que no se sube) y la web no se toca: los textos se descargan y los pega Marcos.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { hostDeExamen } from "../../examen/comparar.js";
import { aHtml, aMarkdown, queDetecta, SERVICIOS, textoLegal, type CualLegal, type DatosLegales } from "../../legal/textos.js";
import type { Web } from "../registro.js";
import { crudo, cuantos, html, type Html } from "../vista.js";
import { elegirWeb, leerExamen, pantalla, sinWebs, webDe, webs } from "./herramientas.js";

const GUARDADOS = join("datos", "legales.json");
const TEXTOS: [CualLegal, string][] = [["aviso-legal", "Aviso legal"], ["privacidad", "Privacidad"], ["cookies", "Cookies"]];
const PLAZOS = ["Un año desde el último mensaje", "Lo que dure la relación y, después, los años que obligue la ley", "Dos años desde el último mensaje"];
type Valores = Record<string, string>;
const leerGuardados = (): Record<string, Valores> => (existsSync(GUARDADOS) ? JSON.parse(readFileSync(GUARDADOS, "utf-8")) : {});

/** Lo escrito en el formulario, con las casillas como sí/no. */
function datosDe(v: Valores): DatosLegales {
  const t = (k: string) => (v[k] ?? "").trim().slice(0, 300);
  return {
    titular: t("titular"), nif: t("nif"), domicilio: t("domicilio"), correo: t("correo"), telefono: t("telefono"), web: t("web-publica"), actividad: t("actividad"),
    registro: t("registro"), colegio: t("colegio"), autorizacion: t("autorizacion"), alojamiento: t("alojamiento"), recibe: t("recibe"),
    conservacion: t("conservacion") || PLAZOS[0], formulario: !!v.formulario, boletin: !!v.boletin,
    servicios: SERVICIOS.filter((s) => v[`s-${s.clave}`]).map((s) => s.clave),
  };
}

/** Lo guardado la otra vez; si no hay nada, lo que se sabe de la web y lo que vio su examen. */
function deEntrada(w: Web): { v: Valores; visto: boolean } {
  const guardado = leerGuardados()[w.id];
  if (guardado) return { v: guardado, visto: false };
  const examen = w.url ? leerExamen(hostDeExamen({ url: w.url } as any)) : undefined;
  const d = examen && queDetecta(examen.visita.paginas);
  return { visto: !!d, v: { "web-publica": w.url ?? "", ...(d?.formulario ? { formulario: "si" } : {}), ...Object.fromEntries((d?.servicios ?? []).map((s) => [`s-${s}`, "si"])) } };
}

const HOJA = `body { margin: 0; padding: 56px 64px; font: 17px/1.55 Figtree, system-ui, sans-serif; color: #1b1d21; overflow-wrap: anywhere; } h1 { font-size: 34px; line-height: 1.1; margin: 0 0 24px; } * + h1 { margin-top: 72px; padding-top: 48px; border-top: 2px solid #1b1d21; } h2 { font-size: 21px; margin: 30px 0 8px; } p { margin: 0 0 12px; } mark { background: #ffd84d; padding: 1px 4px; } table { width: 100%; border-collapse: collapse; font-size: 15px; } th, td { text-align: left; vertical-align: top; padding: 9px 12px 9px 0; border-bottom: 1px solid #d5d8dd; }`;
export const vistaLegal = (v: Valores): string => `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Páginas legales</title><style>${HOJA}</style></head><body>${TEXTOS.map(([c]) => aHtml(textoLegal(c, datosDe(v)))).join("")}</body></html>`;

/** Guarda lo escrito y da el archivo pedido. */
export function archivoLegal(v: Valores): { datos: Buffer; nombre: string } | undefined {
  const w = webDe(v.web);
  if (!w) return undefined;
  const { que, web: _, ...resto } = v;
  writeFileSync(GUARDADOS, JSON.stringify({ ...leerGuardados(), [w.id]: resto }, null, 2) + "\n");
  if (que === "aviso") return { datos: readFileSync(join("plantillas", "cookies", "cookies.js")), nombre: "cookies.js" };
  const cual = TEXTOS.find(([c]) => c === que)?.[0];
  if (!cual) return undefined;
  const texto = textoLegal(cual, datosDe(v));
  return v.formato === "md" ? { datos: Buffer.from(aMarkdown(texto)), nombre: `${cual}.md` } : { datos: Buffer.from(aHtml(texto)), nombre: `${cual}.html` };
}

export function paginaLegal(id?: string): string {
  const w = webDe(id);
  let cuerpo: Html = html``;
  if (w) {
    const { v, visto } = deEntrada(w);
    const campo = (k: string, t: string, ejemplo = "", ayuda = "") => html`<div class="campo"><label for="${k}">${t}</label><input type="text" id="${k}" name="${k}" value="${v[k] ?? ""}" maxlength="300" placeholder="${ejemplo}">${ayuda ? html`<div class="ayuda">${ayuda}</div>` : ""}</div>`;
    const casilla = (k: string, t: string, nota = "") => html`<label class="casilla"><input type="checkbox" name="${k}" value="si"${crudo(v[k] ? " checked" : "")}><span>${t}${nota ? html`<small>${nota}</small>` : ""}</span></label>`;
    const masDatos = ["registro", "colegio", "autorizacion", "alojamiento", "recibe"].some((k) => v[k]);
    const detectado = visto && SERVICIOS.filter((s) => v[`s-${s.clave}`]).length;
    cuerpo = html`<div class="dos-columnas carta-pantalla">
      <form class="formulario legal" method="post" action="/herramientas/legal/archivo" data-vista="/herramientas/legal/vista" data-descarga>
        <input type="hidden" name="web" value="${w.id}">
        <div class="campo-doble">${campo("titular", "Titular", "Nombre y apellidos, o la empresa")}${campo("nif", "NIF")}</div>
        ${campo("domicilio", "Domicilio", "Calle, número, código postal y pueblo")}
        <div class="campo-doble">${campo("correo", "Correo")}${campo("telefono", "Teléfono (opcional)")}</div>
        ${campo("web-publica", "Dirección de la web", "https://…")}
        ${campo("actividad", "La web informa sobre…", "un bar en Madridejos")}
        <details class="mas-legal"${crudo(masDatos ? " open" : "")}><summary>Solo si le toca</summary><div>
          ${campo("registro", "Registro mercantil", "Registro Mercantil de Toledo, tomo…, hoja…", "Sociedades.")}
          ${campo("colegio", "Colegio profesional", "Colegio de…, n.º de colegiado, título y país", "Médicos, abogados, arquitectos…")}
          ${campo("autorizacion", "Autorización administrativa", "Quién la da y su número", "Alojamientos turísticos, centros sanitarios…")}
          ${campo("alojamiento", "Dónde está alojada", "Cloudflare, Inc.")}
          ${campo("recibe", "Quién reparte los mensajes del formulario", "Formspree, Web3Forms…")}
        </div></details>
        <fieldset class="grupo-legal"><legend>Qué tiene la web</legend>${visto ? html`<p class="ayuda">Marcado con lo que vio su examen${detectado ? `: ${cuantos(detectado, "servicio", "servicios")} de otras empresas` : ""}. Repásalo.</p>` : ""}
          ${casilla("formulario", "Formulario de contacto")}${casilla("boletin", "Boletín por correo")}
          ${SERVICIOS.map((s) => casilla(`s-${s.clave}`, s.nombre, s.clave === "fuentes" ? "Mejor sube la letra con la web y desmárcalo." : ""))}
        </fieldset>
        <div class="campo-doble"><div class="campo"><label for="conservacion">Cuánto se guardan los mensajes</label><select id="conservacion" name="conservacion">${PLAZOS.map((p) => html`<option${crudo(v.conservacion === p ? " selected" : "")}>${p}</option>`)}</select></div>
        <div class="campo"><label for="formato">Formato</label><select id="formato" name="formato"><option value="html">HTML</option><option value="md"${crudo(v.formato === "md" ? " selected" : "")}>Markdown</option></select></div></div>
        <div><h2 class="descargas-titulo">Descargar</h2><div class="acciones-herramienta">${TEXTOS.map(([c, t], i) => html`<button class="boton${i ? "" : " boton-principal"}" type="submit" name="que" value="${c}">${t}</button>`)}<button class="boton" type="submit" name="que" value="aviso">Aviso para aceptar cookies</button></div>
        <p class="ayuda">El aviso solo hace falta si la web usa cookies de otras empresas. Dentro del archivo pone cómo colocarlo.</p></div>
      </form>
      <div class="lado-legal"><div class="hoja-previa"><iframe title="Vista previa" src="/herramientas/legal/vista?${new URLSearchParams(v).toString()}" sandbox></iframe></div>
      <p class="nota">Es un punto de partida, no un consejo legal: que lo repase quien lleve los papeles del negocio. Los datos se quedan en este ordenador.</p></div>
    </div>`;
  }
  return pantalla("Páginas legales", "Aviso legal, privacidad y cookies con los datos del negocio y lo que usa la web. En amarillo, lo que falta por escribir.", webs().length ? html`${elegirWeb("/herramientas/legal", w)}${cuerpo}` : sinWebs());
}
