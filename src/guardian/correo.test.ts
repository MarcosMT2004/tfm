// El correo que recibe el cliente cuando un cambio se frena (ronda 18): lo que hay que hacer, sin nada técnico.
import { test } from "node:test";
import assert from "node:assert/strict";
import { correoDelInforme, htmlDelCorreo, sinCarpetas, textoDelCorreo } from "./correo.js";

const base = {
  web: "Bar <Olmo>",
  avisos: [
    { grave: false, donde: "Inicio › Foto", que: "se recorta un poco", hacer: "usa una apaisada" },
    { grave: true, donde: "Carta › Platos (nº 2) › Precio", que: "tiene que ser un número", hacer: "escribe solo la cifra" },
  ],
  cambios: [{ campo: "Carta › Platos (nº 2) › Precio", antes: "«8»", despues: "«ocho <b>»" }],
};

test("primero que la web está bien; luego qué arreglar, dónde está y el botón del panel", () => {
  const h = htmlDelCorreo({ ...base, panel: "https://app.pagescms.org/github/yo/bar/contenido" });
  assert.match(h, /Tu cambio no se ha publicado[^]*Tu web sigue como estaba[^]*tiene que ser un número[^]*Escribe solo la cifra[^]*Abre <b>Carta<\/b>, <b>Platos \(nº 2\)<\/b> y busca <b>Precio<\/b>/i);
  assert.match(h, /href="https:\/\/app\.pagescms\.org\/github\/yo\/bar\/contenido"[^>]*>Abrir mi panel/);
  assert.ok(h.indexOf("Tiene que ser un número") < h.indexOf("Se recorta un poco"), "lo que frena, delante");
});

test("lo que escribe el cliente va escapado y no hay detalles técnicos", () => {
  const h = htmlDelCorreo(base);
  assert.match(h, /Bar &lt;Olmo&gt;/);
  assert.match(h, /ocho &lt;b&gt;/);
  assert.doesNotMatch(h, /técnic|<script|<details/);
  assert.doesNotMatch(h, /Abrir mi panel/); // sin dirección no hay botón
});

test("un aviso general no manda a buscar un campo que no existe", () => {
  const h = htmlDelCorreo({ ...base, avisos: [{ grave: true, general: true, donde: "los cambios de esta vez", que: "la web no se puede generar", hacer: "avisa a Marcos" }] });
  assert.doesNotMatch(h, /y busca|En tu panel/);
  assert.match(h, />Tu web<\/p>/);
});

test("una foto que falta se dice una vez, sin nombres de archivos de la web", () => {
  const general = { grave: true, donde: "los cambios de esta vez", que: "una página enlaza una foto o archivo que no existe (index.html → img/x.jpg)", hacer: "vuelve a elegir la foto" };
  const h = htmlDelCorreo({ ...base, avisos: [{ grave: true, donde: "Portada › Foto", que: "la foto «x.jpg» no existe", hacer: "elige otra" }, general] });
  assert.doesNotMatch(h, /una página enlaza/i);
  assert.match(h, /Corrige esto y guarda/);
  assert.doesNotMatch(htmlDelCorreo({ ...base, avisos: [general] }), /index\.html/);
});

test("las imágenes que hay se ven dentro del correo, con su explicación por si no cargan", () => {
  assert.doesNotMatch(htmlDelCorreo(base), /<img/);
  const h = htmlDelCorreo({ ...base, adjuntos: ["panel.png", "comparacion.png"] });
  assert.match(h, /El campo, en tu panel[^]*<img src="cid:panel\.png" alt="[^"]+"[^]*cómo quedaría[^]*<img src="cid:comparacion\.png" alt="[^"]+"/);
  assert.doesNotMatch(htmlDelCorreo({ ...base, adjuntos: ["comparacion.png"] }), /cid:panel/);
});

test("el color y la firma son los de quien hace la web; un color raro no se cuela", () => {
  assert.match(htmlDelCorreo({ ...base, marca: { nombre: "Estudio Sol", color: "#123456" } }), /#123456[^]*Estudio Sol/);
  assert.doesNotMatch(htmlDelCorreo({ ...base, marca: { color: 'red" onload="x' } }), /onload/);
});

test("si el cambio se publicó con un aviso, lo primero es que ya está en la web y que puede dejarlo así", () => {
  const h = htmlDelCorreo({ ...base, avisos: [base.avisos[0]], adjuntos: ["comparacion.png"] });
  assert.match(h, /Tu cambio ya está en la web[^]*Si está bien así, no tienes que hacer nada[^]*Se recorta un poco[^]*Ahora: /);
  assert.equal(h.match(/Se recorta un poco/g)?.length, 1);
  assert.doesNotMatch(h, /no se ha publicado|Corrige|quedaría/);
});

test("versión solo texto: dice lo mismo, sin etiquetas y con la dirección del panel", () => {
  const t = textoDelCorreo(htmlDelCorreo({ ...base, panel: "https://app.pagescms.org/github/yo/bar/contenido", adjuntos: ["panel.png"] }));
  assert.match(t, /^Bar <Olmo>\n+Tu cambio no se ha publicado\n/);
  assert.match(t, /Qué hacer: Escribe solo la cifra\. Abre Carta, Platos \(nº 2\) y busca Precio\./);
  assert.match(t, /Abrir mi panel: https:\/\/app\.pagescms\.org\/github\/yo\/bar\/contenido/);
  assert.match(t, /Tu cambio: «ocho <b>»/); // lo que escribió el cliente, tal cual
  assert.doesNotMatch(t, /style=|&lt;|cid:|\n\n\n/);
});

test("el correo del informe del mes: las cifras delante y el resto, en el PDF", () => {
  const h = correoDelInforme({ web: "Bar <Olmo>", mes: "diciembre de 2026", cifras: [{ n: 4, que: "cambios publicados" }, { n: 0, que: "frenados" }], marca: { nombre: "Estudio Sol", color: "#123456" } });
  assert.match(h, /#123456[^]*Bar &lt;Olmo&gt;[^]*Tu web en diciembre de 2026[^]*>4<[^]*cambios publicados[^]*>0<[^]*PDF adjunto[^]*Estudio Sol/);
});

test("de una foto se dice el nombre y no la carpeta, salvo que solo cambie la carpeta", () => {
  assert.deepEqual(sinCarpetas({ antes: "«/img/subidas/bodegon.jpg»", despues: "«/img/subidas/IMG_2041.JPG»" }), { antes: "«bodegon.jpg»", despues: "«IMG_2041.JPG»" });
  assert.deepEqual(sinCarpetas({ antes: "«/a/x.jpg»", despues: "«/b/x.jpg»" }), { antes: "«/a/x.jpg»", despues: "«/b/x.jpg»" });
  assert.equal(sinCarpetas({ antes: "«uno»", despues: "«mira en www.bar.es/foto.jpg»" }).despues, "«mira en www.bar.es/foto.jpg»");
});

test("si se frena, dice también cómo dejarlo como estaba; si se publicó o no hay panel, no", () => {
  const con = (grave: boolean, panel?: string) => htmlDelCorreo({ web: "Taller", avisos: [{ grave, donde: "Servicios", que: "se ha borrado la foto", hacer: "elige otra" }], cambios: [], panel });
  assert.match(con(true, "https://p.org"), /«Acciones», pulsa «Deshacer mi último cambio»/);
  assert.doesNotMatch(con(false, "https://p.org"), /Deshacer/);
  assert.doesNotMatch(con(true), /Deshacer/);
});
