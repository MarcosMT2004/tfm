// Herramienta «Cargar un Excel» (ronda 8 y, desde la 15, también para cambiar lo que ya está): la pantalla.
// Se suelta el archivo o se pegan las celdas, se ve qué cambia en la web y qué no vale, se corrige allí mismo y
// se propone en GitHub. Lo que decide qué es nuevo y qué cambia está en ../tabla.ts; leer el archivo, en ../xlsx.ts.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { CampoPanel } from "../../cliente-torpe/panel.js";
import { bajarContenido } from "../contenido-web.js";
import { abrirPullRequest } from "../github.js";
import { aplicarCarga, aTexto, comoTexto, desdeLosTitulos, destinos, emparejarColumnas, leerTabla, prepararCarga, type Carga, type Destino, type FilaDeLaCarga } from "../tabla.js";
import { bloque, chip, crudo, cuantos, html, mayuscula, vacio, type Html } from "../vista.js";
import { escribirXlsx, leerXlsx, textoDelArchivo } from "../xlsx.js";
import { DIBUJO_BIEN, DIBUJO_MAL, elegirWeb, noSePudo, pantalla, propuestaLista, ramaNueva, sinWebs, webDe, webs, type ConRepo } from "./herramientas.js";

/** «Fecha (opcional; sin fecha sale la primera)» → «Fecha»: en la hoja solo hace falta el nombre. */
const nombreCorto = (c: CampoPanel) => (c.label ?? c.name).replace(/\s*\([^)]*\)/g, "").trim() || c.name;
const opcionesDe = (c: CampoPanel): string[] | undefined => (c.type === "boolean" ? ["sí", "no"] : c.type === "select" ? ((c.options?.values ?? []) as any[]).map((x) => String(x?.label ?? x?.value ?? x)) : undefined);

const ayudaCampo = (c: CampoPanel): string =>
  [
    c.required ? "obligatorio" : "",
    c.type === "number" ? "número" : c.type === "date" ? "día/mes/año" : opcionesDe(c)?.join(" / ") ?? (c.type === "image" ? "ruta de una foto ya subida" : c.options?.maxlength ? `hasta ${c.options.maxlength} letras` : ""),
  ].filter(Boolean).join(", ");

/** La hoja para el cliente: en blanco, o con lo que hay ahora en la web para que cambie lo que quiera y la devuelva. */
export async function plantillaExcel(id: string, destino: string, llena: boolean): Promise<{ datos: Buffer; nombre: string } | undefined> {
  const w = webDe(id);
  if (!w) return undefined;
  const { carpeta } = await bajarContenido(w.repo);
  const d = destinos(carpeta, ".pages.yml").find((x) => x.id === destino);
  if (!d) return undefined;
  const filas = llena ? d.actuales.map((a) => d.campos.map((c) => (typeof a[c.name] === "number" ? (a[c.name] as number) : comoTexto(a[c.name], c)))) : [];
  const nombre = `${w.id}-${d.etiqueta}`.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/-$/, "");
  return { datos: escribirXlsx(d.etiqueta, [d.campos.map(nombreCorto), ...filas], d.campos.map(opcionesDe)), nombre: `${nombre}.xlsx` };
}

/** La tabla que llega: pegada, o de un archivo (y entonces, de su hoja que más se parece a lo que pide el panel). */
function tablaDe(v: Record<string, string>, d: Destino): { tabla: string[][]; hoja?: string; hojas: string[] } {
  if (!v.archivo) return { tabla: desdeLosTitulos(leerTabla(v.tabla ?? ""), d.campos), hojas: [] };
  const datos = Buffer.from(v.archivo, "base64");
  if (datos.readUInt16LE(0) === 0xcfd0) throw new Error("Es un Excel antiguo (.xls). Ábrelo y guárdalo como «Libro de Excel (.xlsx)».");
  if (datos.toString("latin1", 0, 2) !== "PK") return { tabla: desdeLosTitulos(leerTabla(textoDelArchivo(datos)), d.campos), hojas: [] };
  const hojas = leerXlsx(datos).filter((h) => h.filas.length).map((h) => ({ nombre: h.nombre, tabla: desdeLosTitulos(h.filas, d.campos) }));
  const reconoce = (h: { tabla: string[][] }) => emparejarColumnas(h.tabla[0] ?? [], d.campos).filter(Boolean).length;
  const elegida = hojas.find((h) => h.nombre === v.hoja) ?? [...hojas].sort((a, b) => reconoce(b) - reconoce(a) || b.tabla.length - a.tabla.length)[0];
  if (!elegida) throw new Error("El archivo está vacío.");
  // todas las filas con las mismas celdas: Excel no escribe las vacías del final
  const ancho = Math.max(...elegida.tabla.map((f) => f.length));
  return { tabla: elegida.tabla.map((f) => Array.from({ length: ancho }, (_x, i) => (f[i] ?? "").trim())), hoja: elegida.nombre, hojas: hojas.map((h) => h.nombre) };
}

interface Revisada {
  tabla: string[][];
  columnas: (string | undefined)[];
  carga: Carga;
  hoja?: string;
  hojas: string[];
}

/** La hoja con lo que se ha corregido en la pantalla (celdas «c3_1», columnas «col1», filas sin marcar), comparada con la web. */
function revisar(v: Record<string, string>, d: Destino): Revisada {
  const { tabla, hoja, hojas } = tablaDe(v, d);
  for (const [k, valor] of Object.entries(v)) {
    const m = k.match(/^c(\d+)_(\d+)$/);
    if (m && tabla[Number(m[1])]) tabla[Number(m[1])][Number(m[2])] = valor.trim();
  }
  const solas = emparejarColumnas(tabla[0] ?? [], d.campos);
  const columnas = solas.map((c, i) => (v[`col${i}`] === undefined ? c : d.campos.find((x) => x.name === v[`col${i}`])?.name));
  const fuera = new Set((v.vistas ?? "").split(",").filter((n) => n && v[`si${n}`] === undefined).map(Number));
  return { tabla, columnas, hoja, hojas, carga: prepararCarga(tabla, columnas, d, { clave: v.clave, soloAnadir: v.clave === "-", quitar: v.quitar === "si", fuera }) };
}

const contar = (carga: Carga, estado: FilaDeLaCarga["estado"]) => carga.filas.filter((f) => f.estado === estado).length;
/** «2 cambian, 1 nueva y se quitan 3». */
function resumen(carga: Carga, quitar: boolean): string {
  const partes = [[contar(carga, "cambia"), "cambia", "cambian"], [contar(carga, "nueva"), "nueva", "nuevas"], [quitar ? carga.noEstan.length : 0, "se quita", "se quitan"]] as [number, string, string][];
  return new Intl.ListFormat("es").format(partes.filter(([n]) => n).map(([n, una, varias]) => cuantos(n, una, varias)));
}

/** El formulario y, si ya hay tabla, lo que haría en la web. */
export async function paginaExcel(v: Record<string, string>): Promise<string> {
  const w = webDe(v.web);
  let cuerpo = html``;
  if (w)
    try {
      const { carpeta } = await bajarContenido(w.repo);
      const sitios = destinos(carpeta, ".pages.yml");
      const d = sitios.find((x) => x.id === v.destino) ?? sitios[0];
      const hoja = (llena: boolean) => `/herramientas/excel/hoja.xlsx?web=${w.id}&destino=${encodeURIComponent(d.id)}${llena ? "&llena=si" : ""}`;
      cuerpo = !d
        ? vacio("Esta web no tiene ninguna lista", "En su panel no hay ningún apartado donde se puedan añadir varias cosas (platos, noticias, servicios…).")
        : v.tabla?.trim() || v.archivo
          ? tablaRevisada(w, d, v, revisar(v, d))
          : html`
        <nav class="filtros-sueltos" aria-label="Dónde se carga">${sitios.map((x) => html`<a href="/herramientas/excel?web=${w.id}&destino=${encodeURIComponent(x.id)}"${crudo(x.id === d.id ? ' aria-current="true"' : "")}>${x.etiqueta} <small>${x.hay}</small></a>`)}</nav>
        <div class="dos-columnas">
          <form class="formulario" method="post" action="/herramientas/excel" data-espera="Comparando con la web" data-hoja>
            <input type="hidden" name="web" value="${w.id}"><input type="hidden" name="destino" value="${d.id}"><input type="hidden" name="archivo">
            <label class="soltar soltar-hoja"><input type="file" accept=".xlsx,.csv,.tsv,.txt"><span><strong>Suelta aquí el Excel</strong> o pulsa para elegirlo</span></label>
            <div class="campo"><label for="tabla">O pega las celdas</label><textarea id="tabla" name="tabla" rows="6" required spellcheck="false" class="pegar" placeholder="${d.campos.slice(0, 3).map(nombreCorto).join("\t")}"></textarea><div class="ayuda">Con la fila de los títulos. Después ves qué cambia; todavía no se toca nada.</div></div>
            <div><button class="boton boton-principal" type="submit">Comparar con la web</button></div>
          </form>
          <section class="bloque"><h2>¿Aún no tienes la hoja?</h2>
            <p>${d.hay ? "Manda al cliente la hoja con lo que hay ahora en su web. Cambia lo que quiera, te la devuelve y la sueltas aquí." : "Manda al cliente la hoja en blanco, con las columnas ya puestas."}</p>
            <p class="acciones-herramienta">${d.hay ? html`<a class="boton" href="${hoja(true)}" download>Hoja con lo que hay ahora</a>` : ""}<a class="boton" href="${hoja(false)}" download>Hoja en blanco</a></p>
            <h3>Columnas que reconoce</h3><ul class="columnas">${d.campos.map((c) => html`<li><strong>${nombreCorto(c)}</strong> <span>${ayudaCampo(c)}</span></li>`)}</ul></section>
        </div>`;
    } catch (e) {
      cuerpo = noSePudo("No se ha podido leer", e, `/herramientas/excel?web=${w.id}&destino=${encodeURIComponent(v.destino ?? "")}`);
    }
  return pantalla("Cargar un Excel", "La carta, los precios o las noticias que te mandan en una hoja: cambia lo que ya está y añade lo nuevo.", webs().length ? html`${elegirWeb("/herramientas/excel", w)}${cuerpo}` : sinWebs());
}

const VISTAS = 80;
const ORDEN = ["mal", "cambia", "nueva", "fuera", "igual"];
const ESTADO = { mal: ["Corregir", "mal"], cambia: ["Cambia", "acento"], nueva: ["Nueva", "bien"], fuera: ["Fuera", "neutro"], igual: ["Igual", "neutro"] } as const;

function tablaRevisada(w: ConRepo, d: Destino, v: Record<string, string>, { tabla, columnas, carga, hoja, hojas }: Revisada): Html {
  const quitar = v.quitar === "si" && carga.noEstan.length > 0;
  const cabecera = tabla[0] ?? [];
  const repetidas = columnas.some((c, i) => c && columnas.indexOf(c) !== i);
  const sobran = d.maximo ? carga.quedan - d.maximo : 0;
  const malas = contar(carga, "mal");
  const queHace = resumen(carga, quitar);
  const [tono, titulo, texto] = !carga.filas.length
    ? ["mal", "Falta la fila de los títulos", "La primera fila tiene que decir qué es cada columna, y debajo, los datos."]
    : !columnas.some(Boolean)
      ? ["mal", "No se reconoce ninguna columna", "Elige arriba de cada columna a qué campo va."]
      : repetidas
        ? ["mal", "Hay dos columnas para el mismo campo", "Deja solo una; la otra, en «No se usa»."]
        : malas
          ? ["mal", `${mayuscula(cuantos(malas, "fila", "filas"))} que corregir`, malas === 1 ? "Corrígela aquí mismo o quítale la marca para dejarla fuera." : "Corrígelas aquí mismo o quítales la marca para dejarlas fuera."]
          : sobran > 0
            ? ["mal", `Sobran ${sobran}: en «${d.etiqueta}» caben ${d.maximo}`, "Quita la marca a las que no quieras añadir."]
            : queHace
              ? ["bien", mayuscula(queHace), `En «${d.etiqueta}», que se queda con ${carga.quedan}.`]
              : ["marca", "La web ya está igual que la hoja", "No hay nada que cambiar."];
  // primero lo que hay que mirar; lo que está igual no se enseña
  const orden = carga.filas.filter((f) => f.estado !== "igual").sort((a, b) => ORDEN.indexOf(a.estado) - ORDEN.indexOf(b.estado) || a.n - b.n);
  const vistas = [...orden.slice(0, VISTAS), ...orden.slice(VISTAS).filter((f) => f.estado === "fuera")];
  const enteros = [...new Set(carga.filas.flatMap((f) => f.fallos.filter((x) => x.columna < 0).map((x) => x.que)))];
  const iguales = contar(carga, "igual");
  const textos = d.campos.filter((c) => c.type === "string" && columnas.includes(c.name));
  const celda = (f: FilaDeLaCarga, k: number) => {
    const valor = tabla[f.n][k] ?? "";
    const campo = d.campos.find((c) => c.name === columnas[k]);
    if (!campo || f.estado === "fuera") return html`<td class="fuera">${valor}</td>`;
    const fallo = f.fallos.find((x) => x.columna === k)?.que;
    if (fallo) {
      const [nombre, id, opciones] = [`c${f.n}_${k}`, `que${f.n}_${k}`, opcionesDe(campo)];
      const nota = html`<small id="${id}">${mayuscula(fallo)}</small>`;
      return opciones
        ? html`<td class="mal"><select name="${nombre}" aria-label="${nombreCorto(campo)}" aria-describedby="${id}"><option value="${valor}">${valor || "Elige"}</option>${opciones.map((o) => html`<option>${o}</option>`)}</select>${nota}</td>`
        : html`<td class="mal"><textarea rows="${Math.min(4, Math.ceil(valor.length / 34) || 1)}" name="${nombre}" aria-label="${nombreCorto(campo)}" aria-describedby="${id}">${valor}</textarea>${nota}</td>`;
    }
    return f.antes[campo.name] === undefined ? html`<td class="${valor.length > 60 ? "larga" : ""}">${valor}</td>` : html`<td class="cambia ${valor.length > 60 ? "larga" : ""}">${f.antes[campo.name] ? html`<del>${f.antes[campo.name]}</del> ` : ""}<ins>${valor}</ins></td>`;
  };
  return html`
    ${bloque(tono as "bien", tono === "mal" ? DIBUJO_MAL : DIBUJO_BIEN, titulo, texto)}
    ${hojas.length > 1 ? html`<form class="filtros-sueltos" method="post" action="/herramientas/excel" aria-label="Hojas del archivo"><input type="hidden" name="web" value="${w.id}"><input type="hidden" name="destino" value="${d.id}"><input type="hidden" name="archivo" value="${v.archivo}">${hojas.map((h) => html`<button name="hoja" value="${h}"${crudo(h === hoja ? ' aria-current="true"' : "")}>${h}</button>`)}</form>` : ""}
    <form method="post" action="/herramientas/excel" data-espera="Comparando con la web" data-revisar>
      <input type="hidden" name="web" value="${w.id}"><input type="hidden" name="destino" value="${d.id}"><textarea name="tabla" hidden>${aTexto(tabla)}</textarea><input type="hidden" name="vistas" value="${vistas.map((f) => f.n).join(",")}">
      ${enteros.length ? html`<ul class="corregir">${enteros.map((q) => html`<li>${mayuscula(q)}: a lo nuevo le hace falta. Añade la columna en la hoja o deja fuera esas filas.</li>`)}</ul>` : ""}
      ${d.hay && textos.length ? html`<div class="campo reconocer"><label for="clave">Cada fila se busca en la web por</label><select id="clave" name="clave">${textos.map((c) => html`<option value="${c.name}"${crudo(c.name === carga.clave ? " selected" : "")}>${nombreCorto(c)}</option>`)}<option value="-"${crudo(carga.clave ? "" : " selected")}>Nada: añadirlas todas al final</option></select></div>` : ""}
      ${vistas.length || !columnas.some(Boolean) ? html`<div class="hoja" tabindex="0" role="region" aria-label="Lo que trae la hoja"><table><thead><tr><th scope="col"><span class="solo-lector">Se usa</span></th>${cabecera.map((c, i) => html`<th scope="col"><span>${c || "(sin título)"}</span><select name="col${i}" aria-label="Campo para la columna «${c || i + 1}»"><option value="">No se usa</option>${d.campos.map((x) => html`<option value="${x.name}"${crudo(x.name === columnas[i] ? " selected" : "")}>${nombreCorto(x)}</option>`)}</select></th>`)}</tr></thead>
      <tbody>${vistas.map((f) => html`<tr class="fila-${f.estado}"><th scope="row"><label><input type="checkbox" name="si${f.n}" value="si"${crudo(f.estado === "fuera" ? "" : " checked")} aria-label="Usar la fila ${f.n}">${chip(ESTADO[f.estado][0], ESTADO[f.estado][1])}</label></th>${cabecera.map((_c, k) => celda(f, k))}</tr>`)}</tbody></table></div>` : ""}
      <p class="nota">${[iguales ? `${mayuscula(cuantos(iguales, "fila está igual y no se enseña", "filas están igual y no se enseñan"))}.` : "", orden.length > vistas.length ? `Se ven ${vistas.length} de ${orden.length}; se han revisado todas.` : "", carga.clave ? "Una celda vacía deja lo que hay en la web." : ""].filter(Boolean).join(" ")}</p>
      ${carga.noEstan.length ? html`<label class="casilla quitar-las"><input type="checkbox" name="quitar" value="si"${crudo(quitar ? " checked" : "")}><span><strong>Quitar de la web ${cuantos(carga.noEstan.length, "que no está", "que no están")} en la hoja</strong><small>${carga.noEstan.slice(0, 8).map((i) => comoTexto(d.actuales[i][carga.clave!]) || "(sin nombre)").join(" · ")}${carga.noEstan.length > 8 ? ` · y ${carga.noEstan.length - 8} más` : ""}</small></span></label>` : ""}
      <p class="acciones-herramienta">${tono === "bien" ? html`<button class="boton boton-principal" type="submit" formaction="/herramientas/excel/proponer">Proponer en la web</button>` : ""}${malas ? html`<button class="boton boton-principal" type="submit">Volver a revisar</button>` : ""}<a class="boton" href="/herramientas/excel?web=${w.id}&destino=${encodeURIComponent(d.id)}">Cargar otra</a></p>
    </form>`;
}

export async function proponerExcel(v: Record<string, string>): Promise<string> {
  const w = webDe(v.web);
  if (!w || !v.tabla) return paginaExcel(v);
  let cuerpo: Html;
  try {
    // otra vez desde el principio con lo último de la web: el cliente ha podido guardar algo mientras tanto
    const { carpeta } = await bajarContenido(w.repo, "contenido", true);
    const d = destinos(carpeta, ".pages.yml").find((x) => x.id === v.destino);
    if (!d) throw new Error("Ese apartado ya no está en el panel.");
    const { carga } = revisar(v, d);
    const quitar = v.quitar === "si";
    const queHace = resumen(carga, quitar);
    if (contar(carga, "mal") || !queHace) return paginaExcel(v);
    const { escritos, borrados } = aplicarCarga(carpeta, d, carga, quitar);
    const nombre = (x: Record<string, unknown>) => comoTexto(x[carga.clave ?? d.campos.find((c) => c.type === "string")?.name ?? ""]) || "(sin nombre)";
    const lineas = [
      ...carga.filas.filter((f) => f.estado === "cambia").map((f) => `- **${nombre(d.actuales[f.actual!])}**: ${Object.keys(f.valores).map((k) => { const c = d.campos.find((x) => x.name === k)!; return `${nombreCorto(c)}, de «${f.antes[k].slice(0, 80)}» a «${comoTexto(f.valores[k], c).slice(0, 80)}»`; }).join("; ")}`),
      ...carga.filas.filter((f) => f.estado === "nueva").map((f) => `- Nueva: **${nombre(f.valores)}**`),
      ...(quitar ? carga.noEstan.map((i) => `- Se quita: **${nombre(d.actuales[i])}**`) : []),
    ];
    const url = await abrirPullRequest(w.repo, {
      rama: ramaNueva("excel"),
      base: "contenido",
      titulo: `${d.etiqueta}: ${queHace} (desde Excel)`,
      cuerpo: [...lineas.slice(0, 100), ...(lineas.length > 100 ? [`- Y ${lineas.length - 100} más.`] : []), "", "Al aceptarla, el Guardián revisa la web y, si está bien, la publica."].join("\n"),
      archivos: new Map(escritos.map((a) => [a, readFileSync(join(carpeta, a))])),
      borrar: borrados,
    });
    cuerpo = propuestaLista(`${mayuscula(queHace)} en «${d.etiqueta}» de ${w.nombre}. Al aceptarla, el Guardián revisa la web y la publica.`, url);
  } catch (e) {
    cuerpo = noSePudo("No se ha podido cargar la tabla", e, `/herramientas/excel?web=${w.id}`);
  }
  return pantalla("Cargar un Excel", w.nombre, cuerpo);
}
