// Pruebas de leer y escribir archivos .xlsx sin librerías (ronda 15).
import { test } from "node:test";
import assert from "node:assert/strict";
import { crearZip, leerZip } from "./zip.js";
import { escribirXlsx, leerXlsx, textoDelArchivo } from "./xlsx.js";

const CABEZA = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
/** Un .xlsx como los que guarda Excel: textos compartidos, formatos de número y fechas contadas en días. */
function deExcel(celdas: string, extra: Record<string, string> = {}) {
  return crearZip(
    new Map(
      Object.entries({
        "xl/workbook.xml": `${CABEZA}<workbook xmlns:r="r"><workbookPr/><sheets><sheet name="Notas" sheetId="1" r:id="rId7"/><sheet name="Carta &amp; vinos" sheetId="2" r:id="rId9"/></sheets></workbook>`,
        "xl/_rels/workbook.xml.rels": `${CABEZA}<Relationships><Relationship Id="rId7" Target="worksheets/sheet1.xml"/><Relationship Target="/xl/worksheets/sheet2.xml" Id="rId9"/></Relationships>`,
        "xl/sharedStrings.xml": `${CABEZA}<sst><si><t>Plato</t></si><si><r><t xml:space="preserve">Pan </t></r><r><rPr><b/></rPr><t>con tomate</t></r><rPh sb="0"><t>no</t></rPh></si><si><t/></si></sst>`,
        "xl/styles.xml": `${CABEZA}<styleSheet><numFmts><numFmt numFmtId="164" formatCode="#,##0.00\\ &quot;€&quot;"/><numFmt numFmtId="165" formatCode="d&quot; de &quot;mmmm"/></numFmts><cellStyleXfs><xf numFmtId="14"/></cellStyleXfs><cellXfs><xf numFmtId="0"/><xf numFmtId="164"/><xf numFmtId="14"/><xf numFmtId="165"/><xf numFmtId="2"/></cellXfs></styleSheet>`,
        "xl/worksheets/sheet1.xml": `${CABEZA}<worksheet><sheetData/></worksheet>`,
        "xl/worksheets/sheet2.xml": `${CABEZA}<worksheet><sheetData>${celdas}</sheetData></worksheet>`,
        ...extra,
      }).map(([k, v]) => [k, Buffer.from(v)]),
    ),
  );
}

test("leerXlsx: textos, precios con su formato, fechas y casillas, cada uno en su columna", () => {
  const hojas = leerXlsx(
    deExcel(
      '<row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="inlineStr"><is><t>Precio</t></is></c></row>' +
        '<row r="3"><c r="A3" t="s"><v>1</v></c><c r="B3" s="1"/><c r="C3" s="1"><v>12.5</v></c><c r="D3" s="2"><v>46239</v></c><c r="E3" t="b"><v>1</v></c><c r="F3"><v>3.3000000000000003</v></c><c r="G3" s="4"><f>1+1</f><v>2</v></c><c r="H3" s="3"><v>46239</v></c></row>',
    ),
  );
  assert.deepEqual(hojas.map((h) => h.nombre), ["Notas", "Carta & vinos"]);
  assert.deepEqual(hojas[0].filas, []);
  assert.deepEqual(hojas[1].filas, [["Plato", "", "Precio"], ["Pan con tomate", "", "12,50 €", "05/08/2026", "sí", "3,3", "2,00", "05/08/2026"]]);
});

test("leerXlsx: una fórmula con error se queda vacía, y lo que no es un .xlsx se dice claro", () => {
  assert.deepEqual(leerXlsx(deExcel('<row><c t="e"><v>#REF!</v></c><c t="str"><f>A1</f><v>a &lt; b &#233;</v></c></row>'))[1].filas, [["", "a < b é"]]);
  assert.throws(() => leerXlsx(Buffer.from("hola")), /\.xlsx/);
});

test("escribirXlsx: lo que se escribe se vuelve a leer igual, con números de verdad", () => {
  const filas = [["Plato", "Precio"], ["Pan & <aceite>", 12.5], ["  dos\nlíneas", ""]];
  const x = escribirXlsx("Carta: platos/postres [del día] y más cosas", filas, [undefined, undefined]);
  const [hoja] = leerXlsx(x);
  assert.equal(hoja.nombre, "Carta platos postres del día y"); // Excel no admite : / [ ] ni más de 31 letras
  assert.deepEqual(hoja.filas, [["Plato", "Precio"], ["Pan & <aceite>", "12,5"], ["  dos\nlíneas"]]);
  assert.match(leerZip(x).get("xl/worksheets/sheet1.xml")!.toString(), /<v>12.5<\/v>/);
});

test("escribirXlsx: una columna con opciones cerradas lleva su desplegable", () => {
  const xml = leerZip(escribirXlsx("Carta", [["Plato", "Vegano"]], [undefined, ["Sí", "No"]])).get("xl/worksheets/sheet1.xml")!.toString();
  assert.match(xml, /<dataValidation type="list"[^>]*sqref="B2:B2000"><formula1>"Sí,No"<\/formula1>/);
});

test("textoDelArchivo: un CSV guardado por el Excel en español (Windows) no pierde las tildes ni el €", () => {
  assert.equal(textoDelArchivo(Buffer.from([0x50, 0xe1, 0x6e, 0x3b, 0x80])), "Pán;€");
  assert.equal(textoDelArchivo(Buffer.from("Pán;€")), "Pán;€");
});

test("leerXlsx: una hora se lee como hora, no como un trozo de día, y un código imposible no rompe la lectura", () => {
  const estilos = `${CABEZA}<styleSheet><numFmts><numFmt numFmtId="170" formatCode="hh:mm"/></numFmts><cellXfs><xf numFmtId="20"/><xf numFmtId="170"/><xf numFmtId="18"/></cellXfs></styleSheet>`;
  const [, h] = leerXlsx(deExcel('<row><c s="0"><v>0.5</v></c><c s="1"><v>0.8958333333333334</v></c><c s="2"><v>0.375</v></c><c t="str"><v>a&#99999999;b</v></c></row>', { "xl/styles.xml": estilos }));
  assert.deepEqual(h.filas, [["12:00", "21:30", "9:00", "ab"]]);
});
