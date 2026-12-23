// El correo que recibe el cliente cuando un cambio se frena (ronda 18): lo que hay que hacer, sin nada técnico.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { cambiosSinPublicar, correoDelInforme, htmlDelCorreo, sinCarpetas, textoDelCorreo } from "./correo.js";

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

test("si hay varios cambios sin publicar, dice que salen todos al corregir y qué quita el botón (mes simulado del 23-12)", () => {
  const panel = "https://app.pagescms.org/github/yo/bar/contenido";
  const solo = htmlDelCorreo({ ...base, panel, sinPublicar: 1 });
  assert.doesNotMatch(solo, /sin publicar/);
  assert.match(solo, /¿Prefieres dejarlo como estaba\?/);
  const varios = htmlDelCorreo({ ...base, panel, sinPublicar: 3 });
  assert.match(varios, /Tienes 3 cambios guardados sin publicar\.<\/b> Saldrán todos en cuanto corrijas esto/);
  assert.match(varios, /«Deshacer mi último cambio» quita solo lo último que guardaste/);
  assert.doesNotMatch(varios, /¿Prefieres dejarlo como estaba\?/);
});

test("cambiosSinPublicar: los guardados desde lo publicado, sin las fotos sueltas ni lo deshecho", () => {
  const dir = mkdtempSync(join(tmpdir(), "sin-publicar-"));
  const git = (quien: string, ...a: string[]) => execFileSync("git", ["-C", join(dir, "despues"), "-c", `user.name=${quien}`, "-c", "user.email=x@x", ...a], { stdio: "ignore" });
  const guardar = (archivo: string, mensaje: string) => {
    writeFileSync(join(dir, "despues", archivo), mensaje);
    git("Rosa", "add", "-A");
    git("Rosa", "commit", "-qm", mensaje);
  };
  try {
    execFileSync("git", ["init", "-q", join(dir, "despues")]);
    guardar("a.json", "Primera versión");
    git("Rosa", "worktree", "add", "-q", "--detach", "../antes");
    guardar("a.json", "Update a.json (via Pages CMS)");
    guardar("foto.jpg", "Create foto.jpg (via Pages CMS)");
    guardar("b.json", "Create b.json (via Pages CMS)");
    assert.equal(cambiosSinPublicar(join(dir, "antes"), join(dir, "despues")), 2);
    git("Guardián", "revert", "--no-edit", "HEAD");
    assert.equal(cambiosSinPublicar(join(dir, "antes"), join(dir, "despues")), 1);
    assert.equal(cambiosSinPublicar(dir, dir), undefined);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("un cambio que espera el visto bueno: está guardado, quién lo mira y que no hay que hacer nada (mes simulado del 23-12)", () => {
  const d = { web: "Bar", avisos: [], cambios: [{ campo: "Carta › Precio", antes: "«12»", despues: "«15»" }], espera: ["Carta › Precio: de «12» a «15»"], panel: "https://app.pagescms.org/github/yo/bar/contenido", marca: { nombre: "Marcos <web>" } };
  const h = htmlDelCorreo(d);
  assert.match(h, /Tu cambio está guardado[^]*Marcos &lt;web&gt; lo mira antes de publicarlo[^]*No tienes que hacer nada/);
  assert.match(h, /Carta › Precio: de «12» a «15»/);
  assert.match(h, /«Deshacer mi último cambio»/); // por si fue sin querer
  assert.doesNotMatch(h, /Corrige|no se ha publicado|ya está en la web|Abrir mi panel|Lo que hemos visto/);
  assert.match(htmlDelCorreo({ ...d, espera: ["Se borra la página «eventos/vendimia.json»"] }), /Se borra la página «vendimia»/);
  // sin marca, y con un aviso leve y otro cambio parado
  const otro = htmlDelCorreo({ ...d, marca: undefined, sinPublicar: 2, avisos: [base.avisos[0]] });
  assert.match(otro, /Quien lleva tu web lo mira/);
  assert.match(otro, /Tienes 2 cambios guardados sin publicar\.<\/b> Saldrán juntos/);
  assert.match(otro, /Ya que estás, mira también[^]*Se recorta un poco/);
  assert.doesNotMatch(otro, /«Deshacer mi último cambio»/);
});
