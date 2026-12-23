// Herramienta «Aligerar fotos»: las que pesan de más y las que no se usan. Lo que hace, en aligerar.ts y sin-usar.ts.
import { type Dirent, existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Aligerado } from "../aligerar.js";
import { bajarContenido, listaDeArchivos } from "../contenido-web.js";
import { abrirPullRequest } from "../github.js";
import { ICONOS_MENU } from "../iconos.js";
import { buscarWeb } from "../registro.js";
import { fotosSinUsar, type SinUsar } from "../sin-usar.js";
import { enCurso, lanzar, type Tarea } from "../tareas.js";
import { bloque, cuantos, fecha, html, type Html, mayuscula, num } from "../vista.js";
import { DIBUJO_BIEN, elegirWeb, noSePudo, pantalla, propuestaLista, ramaNueva, sinWebs, TSX, webDe, webs } from "./comun.js";

const carpetaFotos = (id: string) => join("datos", "cache", "fotos", id);

type ResumenFotos = Aligerado & { repo: string; rama: string; fecha: string };

const leerFotos = (id: string): ResumenFotos | undefined => {
  const f = join(carpetaFotos(id), "resumen.json");
  return existsSync(f) ? JSON.parse(readFileSync(f, "utf-8")) : undefined;
};

const carpetaSinUsar = (id: string) => join("datos", "cache", "fotos-sin-usar", id);

const leerSinUsar = (id: string): SinUsar | undefined => {
  const f = join(carpetaSinUsar(id), "resumen.json");
  return existsSync(f) ? JSON.parse(readFileSync(f, "utf-8")) : undefined;
};

export const fotoSinUsar = (id: string, n: number) => {
  const f = buscarWeb(id) && leerSinUsar(id)?.fotos[n] && join(carpetaSinUsar(id), String(n));
  return f && existsSync(f) ? readFileSync(f) : undefined;
};

const megas = (b: number) => (b < 104858 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${num(b / 1048576)} MB`);

/** Una foto de antes o de después, solo si está en la lista (no vale cualquier ruta del ordenador). */
export function fotoAligerada(id: string, cual: "antes" | "despues", n: number): { datos: Buffer; png: boolean } | undefined {
  const f = buscarWeb(id) && leerFotos(id)?.fotos[n];
  const ruta = f && join(carpetaFotos(id), cual === "antes" ? "originales" : "nuevas", f.archivo);
  return ruta && existsSync(ruta) ? { datos: readFileSync(ruta), png: /\.png$/i.test(ruta) } : undefined;
}

export function paginaFotos(id?: string): string {
  const w = webDe(id);
  const r = w && leerFotos(w.id);
  const total = (k: "antes" | "despues") => r!.fotos.reduce((s, f) => s + f[k].bytes, 0);
  let cuerpo = html``;
  if (w && r?.fotos.length) {
    const [antes, despues] = [total("antes"), total("despues")];
    cuerpo = html`
      ${bloque("marca", ICONOS_MENU.herramientas, `De ${megas(antes)} a ${megas(despues)}`, `${mayuscula(cuantos(r.fotos.length, "foto pesa", "fotos pesan"))} un ${Math.round((1 - despues / antes) * 100)} % menos. Mantienen su nombre y su forma, con 2000 píxeles como mucho.`)}
      <form class="acciones-herramienta" method="post" action="/herramientas/fotos/proponer" data-espera="Subiendo las fotos…"><input type="hidden" name="web" value="${w.id}"><button class="boton boton-principal" type="submit">Proponer en la web</button><button class="boton" type="submit" formaction="/herramientas/fotos">Mirar otra vez</button></form>
      <ul class="galeria">${r.fotos.slice(0, 60).map((f, i) => html`<li><div class="antes-despues"><img loading="lazy" src="/herramientas/fotos/${w.id}/antes/${i}" alt="Antes"><img loading="lazy" src="/herramientas/fotos/${w.id}/despues/${i}" alt="Después"></div><p><strong>${f.archivo.split("/").pop()}</strong><span>${megas(f.antes.bytes)} → ${megas(f.despues.bytes)}</span></p></li>`)}</ul>
      ${r.fotos.length > 60 ? html`<p class="nota">Y ${r.fotos.length - 60} más.</p>` : ""}
      ${r.fallidas.length ? html`<p class="nota">No se han podido abrir: ${r.fallidas.join(", ")}.</p>` : ""}`;
  } else if (w)
    cuerpo = html`${r ? bloque("bien", DIBUJO_BIEN, "Las fotos ya están bien", `${r.miradas ? `Se han mirado las ${r.miradas} que pesan más de 300 KB y no se gana nada reduciéndolas` : "Ninguna pesa más de 300 KB"} (${fecha(r.fecha)}).`) : ""}
      <section class="bloque"><h2>${r ? "Mirarlo otra vez" : "Buscar fotos pesadas"}</h2><p>Se bajan las fotos de más de 300 KB, se reducen en este ordenador y se enseñan las de antes y las de después. En la web no cambia nada hasta que aceptas la propuesta.</p>
      <form method="post" action="/herramientas/fotos" data-espera="Empezando…"><input type="hidden" name="web" value="${w.id}"><button class="boton boton-principal" type="submit">Buscar en ${w.nombre}</button></form></section>`;
  const s = w && leerSinUsar(w.id);
  if (w && s?.fotos.length)
    cuerpo = html`${cuerpo}<form method="post" action="/herramientas/fotos/borrar" data-espera="Proponiendo…"><input type="hidden" name="web" value="${w.id}">
      <div class="cabeza-lista"><div><h2>${mayuscula(cuantos(s.fotos.length, "foto que nadie usa", "fotos que nadie usa"))}</h2><p class="nota">Su nombre no sale en ningún archivo de la web. Suelen ser las viejas que el cliente cambió. Marca las que sobren: ${megas(s.fotos.reduce((n, f) => n + f.bytes, 0))} en total.</p></div><button class="boton" type="submit">Proponer quitar las marcadas</button></div>
      <ul class="galeria sin-usar">${s.fotos.slice(0, 60).map((f, i) => html`<li><label><img loading="lazy" src="/herramientas/fotos/${w.id}/sin-usar/${i}" alt=""><p><input type="checkbox" name="foto-${i}" value="si"><strong>${f.archivo.split("/").pop()}</strong><span>${megas(f.bytes)}</span></p></label></li>`)}</ul>
      ${s.fotos.length > 60 ? html`<p class="nota">Se enseñan las 60 que más pesan.</p>` : ""}</form>`;
  else if (w && s) cuerpo = html`${cuerpo}<p class="nota">Ninguna de las ${s.de} fotos de la web sobra: todas salen en algún sitio.</p>`;
  return pantalla("Aligerar fotos", "Las fotos pesadas son lo que más tarda en cargar una web, sobre todo en el móvil.", webs().length ? html`${elegirWeb("/herramientas/fotos", w)}${cuerpo}` : sinWebs());
}

export function aligerarFotos(v: Record<string, string>): Tarea | undefined {
  const w = webDe(v.web);
  if (!w) return undefined;
  const id = `fotos-${w.id}`;
  return (
    enCurso(id) ??
    lanzar({
      titulo: `Aligerar las fotos de ${w.nombre}`,
      webId: id,
      pasos: [{ titulo: "Reducir las fotos", orden: process.execPath, args: [TSX, "src/app/aligerar.ts", "--repo", w.repo, "--rama", "contenido", "--salida", carpetaFotos(w.id)], conToken: true }, { titulo: "Buscar las que nadie usa", orden: process.execPath, args: [TSX, "src/app/sin-usar.ts", "--repo", w.repo, "--rama", "contenido", "--salida", carpetaSinUsar(w.id)], codigosBien: [1], conToken: true }],
      resultado: { url: `/herramientas/fotos?web=${w.id}`, texto: "Ver las fotos" },
    })
  );
}

export async function proponerFotos(v: Record<string, string>): Promise<string> {
  const w = webDe(v.web);
  const r = w && leerFotos(w.id);
  if (!w || !r?.fotos.length) return paginaFotos(v.web);
  let cuerpo: Html;
  try {
    // si el cliente ha cambiado una foto desde entonces, esa se deja como está
    const ahora = new Map((await listaDeArchivos(w.repo, "contenido", true)).map((a) => [a.ruta, a.sha]));
    const siguen = r.fotos.filter((f) => ahora.get(f.archivo) === f.huella);
    if (!siguen.length) throw new Error("Las fotos de la web han cambiado desde que se miraron. Vuelve a buscar.");
    const suma = (k: "antes" | "despues") => megas(siguen.reduce((s, f) => s + f[k].bytes, 0));
    const url = await abrirPullRequest(w.repo, {
      rama: ramaNueva("fotos"),
      base: "contenido",
      titulo: `Fotos más ligeras: de ${suma("antes")} a ${suma("despues")}`,
      cuerpo: [`${cuantos(siguen.length, "foto", "fotos")} con el mismo nombre y la misma forma, reducidas a 2000 píxeles como mucho.`, "", "| Foto | Antes | Después |", "|---|---|---|", ...siguen.map((f) => `| ${f.archivo} | ${megas(f.antes.bytes)} | ${megas(f.despues.bytes)} |`), "", "Al aceptarla, el Guardián revisa la web y, si está bien, la publica."].join("\n"),
      archivos: new Map(siguen.map((f) => [f.archivo, readFileSync(join(carpetaFotos(w.id), "nuevas", f.archivo))])),
    });
    cuerpo = propuestaLista(`${mayuscula(cuantos(siguen.length, "foto", "fotos"))} de ${w.nombre}: de ${suma("antes")} a ${suma("despues")}.`, url);
  } catch (e) {
    cuerpo = noSePudo("No se han podido proponer las fotos", e, `/herramientas/fotos?web=${w.id}`);
  }
  return pantalla("Aligerar fotos", w.nombre, cuerpo);
}

export async function proponerBorrarFotos(v: Record<string, string>): Promise<string> {
  const w = webDe(v.web);
  const s = w && leerSinUsar(w.id);
  const marcadas = s?.fotos.filter((_f, i) => v[`foto-${i}`]) ?? [];
  if (!w || !marcadas.length) return paginaFotos(v.web);
  let cuerpo: Html;
  try {
    // el cliente puede haber puesto una de ellas mientras tanto: se vuelve a mirar lo último que ha guardado
    const { carpeta, archivos } = await bajarContenido(w.repo, "contenido", true);
    const textos = new Map((readdirSync(carpeta, { recursive: true, withFileTypes: true }) as Dirent[]).filter((f) => f.isFile()).map((f) => [join(f.parentPath, f.name), readFileSync(join(f.parentPath, f.name), "utf-8")]));
    const sobran = new Set(fotosSinUsar(archivos, textos).map((f) => `${f.ruta} ${f.sha}`));
    const quitar = marcadas.filter((f) => sobran.has(`${f.archivo} ${f.huella}`));
    if (!quitar.length) throw new Error("Las fotos marcadas ya se usan o han cambiado. Vuelve a buscar.");
    const url = await abrirPullRequest(w.repo, {
      rama: ramaNueva("fotos-sin-usar"),
      base: "contenido",
      titulo: `Quitar ${cuantos(quitar.length, "foto", "fotos")} que no se ${quitar.length === 1 ? "usa" : "usan"}`,
      cuerpo: ["Su nombre no sale en ningún archivo de la web:", "", ...quitar.map((f) => `- ${f.archivo} (${megas(f.bytes)})`), "", "Si alguna hace falta, siempre se puede recuperar del historial. Al aceptarla, el Guardián revisa la web y, si está bien, la publica."].join("\n"),
      archivos: new Map(),
      borrar: quitar.map((f) => f.archivo),
    });
    cuerpo = propuestaLista(`Quitar ${cuantos(quitar.length, "foto", "fotos")} de ${w.nombre}.`, url);
  } catch (e) {
    cuerpo = noSePudo("No se ha podido proponer", e, `/herramientas/fotos?web=${w.id}`);
  }
  return pantalla("Aligerar fotos", w.nombre, cuerpo);
}
