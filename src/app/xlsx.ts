// Leer y escribir hojas de Excel (.xlsx) sin librerías (ronda 15). Un .xlsx es un ZIP con archivos XML dentro:
//   xl/workbook.xml        → los nombres de las hojas          xl/worksheets/… → las celdas de cada una
//   xl/sharedStrings.xml   → los textos, que las celdas citan por su número
//   xl/styles.xml          → los formatos: sin ellos, una fecha es un número de días y «12,50 €», un 12.5
import { crearZip, leerZip } from "./zip.js";

export interface Hoja {
  nombre: string;
  filas: string[][];
}

const deCodigo = (codigo: number) => (codigo <= 0x10ffff ? String.fromCodePoint(codigo) : ""); // un código que no existe no puede tirar la lectura
const sinEntidades = (t: string) =>
  t.replace(/&(?:#x([\da-f]+)|#(\d+)|(lt|gt|amp|quot|apos));/gi, (_t, hex, dec, nombre) => (nombre ? { lt: "<", gt: ">", amp: "&", quot: '"', apos: "'" }[nombre as string]! : deCodigo(hex ? parseInt(hex, 16) : Number(dec))));
const atributo = (etiqueta: string, nombre: string) => {
  const m = etiqueta.match(new RegExp(`\\s${nombre}="([^"]*)"`));
  return m ? sinEntidades(m[1]) : undefined;
};
/** Cada <nombre …>…</nombre> (o <nombre …/>): sus atributos y lo de dentro. */
const partes = (xml: string, nombre: string) => [...xml.matchAll(new RegExp(`<${nombre}(\\s[^>]*?)?(?:/>|>([\\s\\S]*?)</${nombre}>)`, "g"))].map((m) => ({ atributos: m[1] ?? "", dentro: m[2] ?? "" }));
/** Un texto puede venir en trozos (una palabra en negrita); <rPh> es la pronunciación en japonés, que no cuenta. */
const texto = (xml: string) => partes(xml.replace(/<rPh[\s\S]*?<\/rPh>/g, ""), "t").map((t) => sinEntidades(t.dentro)).join("");

/** Los formatos que Excel lleva de serie y no escribe en el archivo; los demás vienen en styles.xml. */
const DE_SERIE: Record<number, string> = { 1: "0", 2: "0.00", 3: "0", 4: "0.00", 5: "0 €", 6: "0 €", 7: "0.00 €", 8: "0.00 €", 9: "0%", 10: "0.00%", 14: "d/m/y", 15: "d/m/y", 16: "d/m", 17: "m/y", 18: "h:mm", 19: "h:mm", 20: "h:mm", 21: "h:mm", 22: "d/m/y", 37: "0", 38: "0", 39: "0.00", 40: "0.00", 42: "0 €", 44: "0.00 €" };

/** El número como se ve en la celda: con sus decimales y su €, o como fecha. */
function numeroComoSeVe(valor: string, formato: string | undefined, desde1904: boolean): string {
  let n = Number(valor);
  if (!Number.isFinite(n)) return valor;
  const f = (formato ?? "").split(";")[0].replace(/"([^"]*)"/g, (_t, x) => (/€/.test(x) ? "€" : "")).replace(/\\./g, "");
  // una fecha se guarda como los días desde el 30-12-1899 (1-1-1904 en los Excel viejos de Mac)
  if (/[dy]/i.test(f.replace(/\[[^\]]*\]/g, ""))) return new Date((Math.floor(n) + (desde1904 ? 1462 : 0) - 25569) * 86400000).toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" });
  // una hora suelta es un trozo de día: 0,5 son las 12:00
  if (/h/i.test(f)) {
    const minutos = Math.round(n * 1440);
    return `${Math.floor(minutos / 60)}:${String(minutos % 60).padStart(2, "0")}`;
  }
  if (f.includes("%")) n *= 100;
  const decimales = f.match(/[0#]\.([0#]+)/)?.[1].length ?? (/0/.test(f) ? 0 : undefined);
  const t = decimales === undefined ? String(Number(n.toPrecision(15))) : n.toFixed(decimales); // 3.3000000000000003 → 3.3
  return t.replace(".", ",") + (f.includes("%") ? " %" : f.includes("€") ? " €" : "");
}

/** «AB12» → 27: en qué columna va la celda. Excel no escribe las vacías, así que hay que mirarlo. */
const columna = (celda: string) => [...celda.replace(/\d/g, "")].reduce((n, l) => n * 26 + l.charCodeAt(0) - 64, 0) - 1;

export function leerXlsx(archivo: Buffer): Hoja[] {
  let zip: Map<string, Buffer>;
  try {
    zip = leerZip(archivo);
  } catch {
    zip = new Map();
  }
  const xml = (ruta: string) => (zip.get(ruta)?.toString("utf-8") ?? "").replace(/<(\/?)\w+:(?=\w)/g, "<$1"); // algunos programas escriben <x:row>
  const libro = xml("xl/workbook.xml");
  if (!libro) throw new Error("No se puede leer. Guárdalo desde Excel como «Libro de Excel (.xlsx)» y vuelve a probar.");
  const desde1904 = /date1904="(1|true)"/.test(libro);
  const textos = partes(xml("xl/sharedStrings.xml"), "si").map((s) => texto(s.dentro));
  const estilos = xml("xl/styles.xml");
  const formatos = new Map(partes(estilos, "numFmt").map((f) => [atributo(f.atributos, "numFmtId"), atributo(f.atributos, "formatCode")]));
  const formatoDe = partes(partes(estilos, "cellXfs")[0]?.dentro ?? "", "xf").map((x) => {
    const id = atributo(x.atributos, "numFmtId");
    return formatos.get(id) ?? DE_SERIE[Number(id)];
  });
  const rutas = new Map(partes(xml("xl/_rels/workbook.xml.rels"), "Relationship").map((r) => [atributo(r.atributos, "Id"), atributo(r.atributos, "Target") ?? ""]));
  return partes(libro, "sheet").map((h) => {
    const destino = rutas.get(atributo(h.atributos, "r:id")) ?? "";
    const filas = partes(xml(destino.startsWith("/") ? destino.slice(1) : `xl/${destino}`), "row").map((fila) => {
      const celdas: string[] = [];
      for (const c of partes(fila.dentro, "c")) {
        const tipo = atributo(c.atributos, "t");
        const valor = sinEntidades(partes(c.dentro, "v")[0]?.dentro ?? "");
        const donde = atributo(c.atributos, "r");
        celdas[donde ? columna(donde) : celdas.length] =
          tipo === "s" ? textos[Number(valor)] ?? "" : tipo === "inlineStr" ? texto(c.dentro) : tipo === "b" ? (valor === "1" ? "sí" : "no") : tipo === "e" ? "" : tipo === "str" || !valor ? valor : numeroComoSeVe(valor, formatoDe[Number(atributo(c.atributos, "s") ?? 0)], desde1904);
      }
      const llenas = Array.from(celdas, (c) => c ?? "");
      while (llenas.length && !llenas[llenas.length - 1]) llenas.pop();
      return llenas;
    });
    return { nombre: atributo(h.atributos, "name") ?? "", filas: filas.filter((f) => f.length) };
  });
}

/** El texto de un CSV: el Excel en español lo guarda con las letras de Windows, y otros programas, en UTF-8. */
export function textoDelArchivo(archivo: Buffer): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(archivo);
  } catch {
    return new TextDecoder("windows-1252").decode(archivo);
  }
}

const conEntidades = (t: string) => t.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const letra = (n: number): string => (n < 26 ? "" : letra(Math.floor(n / 26) - 1)) + String.fromCharCode(65 + (n % 26));

/**
 * Una hoja con la primera fila (los títulos) en negrita y fija. `opciones`: lo que se puede elegir en cada
 * columna; sale como un desplegable, y así el cliente no escribe algo que no vale.
 */
export function escribirXlsx(nombre: string, filas: (string | number)[][], opciones: (string[] | undefined)[] = []): Buffer {
  const cabeza = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const hojas = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
  const rel = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const paquete = "http://schemas.openxmlformats.org/package/2006";
  const titulo = nombre.replace(/[\\/*?:[\]]/g, " ").replace(/\s+/g, " ").trim().slice(0, 31).trim() || "Hoja";
  const ancho = (i: number) => Math.min(60, Math.max(12, ...filas.map((f) => String(f[i] ?? "").length + 3)));
  const celda = (v: string | number, i: number, n: number) => {
    const sitio = `r="${letra(i)}${n + 1}" s="${n ? 2 : 1}"`;
    return v === "" ? "" : typeof v === "number" ? `<c ${sitio}><v>${v}</v></c>` : `<c ${sitio} t="inlineStr"><is><t xml:space="preserve">${conEntidades(v)}</t></is></c>`;
  };
  const listas = opciones.flatMap((o, i) => {
    const lista = o?.join(",") ?? "";
    // Excel solo admite aquí listas cortas y sin comas dentro de cada opción
    return o?.length && lista.length < 250 && !o.some((x) => /[",]/.test(x)) ? [`<dataValidation type="list" allowBlank="1" showErrorMessage="1" sqref="${letra(i)}2:${letra(i)}2000"><formula1>"${conEntidades(lista)}"</formula1></dataValidation>`] : [];
  });
  const archivos: Record<string, string> = {
    "[Content_Types].xml": `<Types xmlns="${paquete}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    "_rels/.rels": `<Relationships xmlns="${paquete}/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `<workbook xmlns="${hojas}" xmlns:r="${rel}"><sheets><sheet name="${conEntidades(titulo)}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `<Relationships xmlns="${paquete}/relationships"><Relationship Id="rId1" Type="${rel}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${rel}/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": `<styleSheet xmlns="${hojas}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf xfId="0"/><xf xfId="0" fontId="1" applyFont="1"/><xf xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
    "xl/worksheets/sheet1.xml": `<worksheet xmlns="${hojas}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${(filas[0] ?? [""]).map((_c, i) => `<col min="${i + 1}" max="${i + 1}" width="${ancho(i)}" customWidth="1"/>`).join("")}</cols><sheetData>${filas.map((f, n) => `<row r="${n + 1}">${f.map((v, i) => celda(v, i, n)).join("")}</row>`).join("")}</sheetData>${listas.length ? `<dataValidations count="${listas.length}">${listas.join("")}</dataValidations>` : ""}</worksheet>`,
  };
  return crearZip(new Map(Object.entries(archivos).map(([ruta, xml]) => [ruta, Buffer.from(cabeza + xml)])));
}
