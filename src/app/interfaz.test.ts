// Pruebas de la interfaz del 22-12-2026 («Un sitio para cada cosa», ver DESIGN.md).
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { AddressInfo } from "node:net";
import type { EstadoWeb } from "./estado.js";
import type { Paso } from "./github.js";
import type { Vigilancia } from "../vigilar/vigilar.js";

const paso = (id: number, estado: Paso["estado"]): Paso => ({
  id, estado, fecha: new Date(Date.now() - 3600_000).toISOString(), url: "", rama: "contenido", titulo: "x", autor: "Ana",
  resultado: { version: 1, web: "w", fecha: "", veredicto: "frenado", cambios: [], nuevas: [], borradas: [], fotosNuevas: [], fotosBorradas: [], segundos: 60,
    avisos: estado === "frenado" ? [{ grave: true, donde: "Inicio › Título", que: "se sale de la pantalla", hacer: "acórtalo" }] : [] },
});
const web = (o: Partial<EstadoWeb> = {}): EstadoWeb => ({
  web: { id: "ana", nombre: "Web de Ana", tipo: "cliente", repo: "yo/ana", url: "https://ana.example/" },
  repo: { repo: "yo/ana", url: "https://github.com/yo/ana", privado: true, ramaPrincipal: "contenido", guardianInstalado: true, ramaContenido: true } as EstadoWeb["repo"],
  pasos: [], reglas: 0, instalar: false, frase: "Guardián activo", detalle: "Último cambio publicado hace 1 h", tono: "bien", alDia: true, ...o,
});
const vigilancia = (avisos: { grave: boolean; que: string }[]): Vigilancia[] => [{ url: "https://ana.example/", avisos } as unknown as Vigilancia];

test("ruta: lo de delante va suave y el campo, destacado; escapa lo que viene de fuera", async () => {
  const { ruta } = await import("./vista.js");
  assert.equal(String(ruta("Proyectos › Casa <b> › Título")), '<span class="ruta"><span>Proyectos › Casa &lt;b&gt; › </span>Título</span>');
  assert.equal(String(ruta("Teléfono")), '<span class="ruta">Teléfono</span>');
});

test("marcarCambio: señala solo lo que cambia, por palabras enteras", async () => {
  const { marcarCambio } = await import("./puerta.js");
  assert.equal(String(marcarCambio("«Diseñamos para vivir y trabajar.»", "«Diseñamos para vivir.»")), "«Diseñamos para <mark>vivir y trabajar.</mark>»");
  assert.equal(String(marcarCambio("«L-V 9-18»", "«L-V 9-14»")), "«L-V <mark>9-18</mark>»");
  assert.equal(String(marcarCambio("«Abrimos los lunes por la tarde»", "«Abrimos los martes por la tarde»")), "«Abrimos los <mark>lunes</mark> por la tarde»");
});

test("marcarCambio: si no tienen nada en común (o no había nada), no se marca nada", async () => {
  const { marcarCambio } = await import("./puerta.js");
  assert.equal(String(marcarCambio("«2»", "«1»")), "«2»");
  assert.equal(String(marcarCambio("«<img>»", "")), "«&lt;img&gt;»");
});

test("menú: «Pendiente» lleva cuántas cosas hay, en rojo si algo está mal ahora, y se dice también en palabras", async () => {
  const { apuntarPendientes, html, pagina } = await import("./vista.js");
  const menu = () => pagina({ titulo: "x", cuerpo: html`` });
  apuntarPendientes(4, true);
  assert.match(menu(), /aria-description="4 cosas pendientes"[^]*?<b class="contador contador-mal" aria-hidden="true">4<\/b>/);
  apuntarPendientes(1, false);
  assert.match(menu(), /aria-description="1 cosa pendiente"[^]*?<b class="contador" aria-hidden="true">1<\/b>/);
  apuntarPendientes(0, false);
  assert.doesNotMatch(menu(), /contador/);
});

test("tarjeta de una web: nombre, estado, porqué y tira, en un solo enlace a su ficha", async () => {
  const { tarjetaWeb } = await import("./paginas/webs.js");
  const h = String(tarjetaWeb(web({ frase: "Último cambio frenado", detalle: "Inicio › Título: se sale de la pantalla", tono: "mal", pasos: [paso(1, "frenado")] }), []));
  assert.match(h, /<a class="tarjeta-enlace" href="\/web\/ana">/);
  assert.match(h, /estado-mal[^]*Último cambio frenado/);
  assert.match(h, /se sale de la pantalla/);
  assert.match(h, /tira-mal/);
});

test("tarjeta: si falla la web publicada, eso manda sobre el estado del Guardián", async () => {
  const { tarjetaWeb } = await import("./paginas/webs.js");
  const h = String(tarjetaWeb(web(), vigilancia([{ grave: true, que: "la portada no responde" }])));
  assert.match(h, /estado-mal[^]*La web publicada falla/);
  assert.match(h, /La portada no responde/);
  assert.doesNotMatch(h, /Guardián activo/);
});

test("tarjeta: un aviso leve se puede dar por bueno, con el botón fuera del enlace; uno grave, no", async () => {
  const { tarjetaWeb } = await import("./paginas/webs.js");
  const leve = String(tarjetaWeb(web(), vigilancia([{ grave: false, que: "un enlace a otra web ya no funciona" }])));
  assert.match(leve, /estado-aviso[^]*Mirar la web publicada/);
  assert.ok(leve.indexOf("Está bien así") > leve.indexOf("</a>"), "un botón dentro de un enlace no vale");
  assert.doesNotMatch(String(tarjetaWeb(web(), vigilancia([{ grave: true, que: "caída" }]))), /Está bien así/);
});

test("comprobaciones de la ficha: cada una con su estado y en palabras", async () => {
  const { comprobaciones } = await import("./paginas/webs.js");
  const bien = comprobaciones(web({ publicacion: { tipo: "bien", web: "https://ana.example/", responde: true }, reglas: 44, reglasSinPoner: 0 }));
  assert.deepEqual(bien.map((c) => [c.que, c.tono]), [["La web en internet", "bien"], ["Última publicación", "bien"], ["Guardián", "bien"], ["Lo que guarda el cliente", "bien"], ["Reglas del panel", "bien"]]);
  const mal = comprobaciones(web({ alDia: false, publicacion: { tipo: "nada", web: "https://ana.example/", responde: false }, reglas: 44, reglasSinPoner: 4, repo: { ...web().repo!, ramaPrincipal: "main" } }));
  assert.deepEqual(mal.map((c) => [c.que, c.valor, c.tono]), [
    ["La web en internet", "No responde", "mal"],
    ["Guardián", "Hay una versión nueva", "acento"],
    ["Lo que guarda el cliente", "No pasa por el Guardián", "aviso"],
    ["Reglas del panel", "40 de 44 puestas", "acento"],
  ]);
  assert.deepEqual(comprobaciones(web({ repo: undefined })), [], "sin GitHub no se inventa nada");
});

test("comprobaciones de la ficha: lo que vio la vigilancia de cada mañana también sale (si no, la tarjeta en amarillo no se entendería)", async () => {
  const { comprobaciones } = await import("./paginas/webs.js");
  const e = web({ publicacion: { tipo: "nada", web: "https://ana.example/", responde: true } });
  assert.deepEqual(comprobaciones(e, vigilancia([{ grave: false, que: "un enlace ya no funciona" }]))[0],
    { que: "La web en internet", valor: "Un enlace ya no funciona", tono: "aviso", enlace: "https://ana.example/" });
  assert.equal(comprobaciones(e, vigilancia([]))[0].valor, "Funciona");
});

test("Pendiente: el botón dice lo que hace, según a dónde lleva", async () => {
  const { textoBoton } = await import("./paginas/bandeja.js");
  assert.equal(textoBoton("/web/ana/historial?cambio=3"), "Ver el cambio");
  assert.equal(textoBoton("/web/ana/historial"), "Ver el historial");
  assert.equal(textoBoton("/web/ana/informe#reglas"), "Elegir reglas");
  assert.equal(textoBoton("/web/ana#tus-cambios"), "Ver qué se rompe");
  assert.equal(textoBoton("/web/ana"), "Abrir la ficha");
  assert.equal(textoBoton("https://github.com/yo/ana/pull/9"), "Abrir la propuesta");
  assert.equal(textoBoton("/token"), "Cambiar el token");
  assert.equal(textoBoton("https://github.com/yo/ana/settings"), "Abrir en GitHub");
  assert.equal(textoBoton("https://ana.example/"), "Abrir la web");
});

test("cabecera de la ficha: en las pestañas que no leen el historial no se dice que está bien sin haberlo mirado", async () => {
  const { fraseDeLaWeb } = await import("./estado.js");
  const sin = { ...web({ pasos: [] }), web: { id: "nueva", nombre: "Nueva", tipo: "cliente" as const } };
  assert.deepEqual(fraseDeLaWeb(sin, false), { frase: "Guardián instalado", detalle: "", tono: "neutro" }, "no se sabe: ni bien ni mal");
  const frenada = { ...sin, pasos: [paso(1, "frenado")] };
  assert.equal(fraseDeLaWeb(frenada, true).frase, "Último cambio frenado");
  assert.equal(fraseDeLaWeb(sin, false).frase, "Último cambio frenado", "se queda con lo último que se leyó");
});

test("Pendiente: el rojo es solo para lo que está mal; un visto bueno que falta va en amarillo", async () => {
  const { pendientes } = await import("./bandeja.js");
  const tonos = (estado: Paso["estado"]) => pendientes([web({ pasos: [paso(1, estado)] })]).filter((p) => p.urgencia === 1).map((p) => p.tono);
  assert.deepEqual(tonos("esperando"), ["acento"]);
  assert.deepEqual(tonos("frenado"), [undefined]);
});

// ── La foto de la portada ──
let carpeta: string;
before(() => { carpeta = mkdtempSync(join(tmpdir(), "miniaturas-")); });
after(() => rmSync(carpeta, { recursive: true, force: true }));

test("miniatura: la primera vez no hay foto y se hace por detrás (una sola vez); después ya sale", async () => {
  const { esperarMiniaturas, pedirMiniatura } = await import("./miniatura.js");
  let veces = 0;
  const hacer = async (_url: string, archivo: string) => { veces++; writeFileSync(archivo, "foto"); };
  assert.equal(pedirMiniatura("a", "https://ana.example/", { carpeta, hacer }), undefined);
  pedirMiniatura("a", "https://ana.example/", { carpeta, hacer });
  await esperarMiniaturas();
  assert.equal(veces, 1);
  const archivo = pedirMiniatura("a", "https://ana.example/", { carpeta, hacer })!;
  assert.equal(readFileSync(archivo, "utf-8"), "foto");
  await esperarMiniaturas();
  assert.equal(veces, 1, "la de hoy vale: no se vuelve a abrir la web");
});

test("miniatura: pasado un día se renueva, y mientras tanto se enseña la vieja", async () => {
  const { esperarMiniaturas, pedirMiniatura } = await import("./miniatura.js");
  const archivo = join(carpeta, "b.jpg");
  writeFileSync(archivo, "vieja");
  const ayer = new Date(Date.now() - 25 * 3600_000);
  utimesSync(archivo, ayer, ayer);
  assert.equal(pedirMiniatura("b", "https://b.example/", { carpeta, hacer: async (_u, a) => writeFileSync(a, "nueva") }), archivo);
  await esperarMiniaturas();
  assert.equal(readFileSync(archivo, "utf-8"), "nueva");
});

test("miniatura: si la web no abre, no pasa nada y no se insiste en cada pantalla", async () => {
  const { esperarMiniaturas, pedirMiniatura } = await import("./miniatura.js");
  let veces = 0;
  const hacer = async () => { veces++; throw new Error("no abre"); };
  pedirMiniatura("c", "https://c.example/", { carpeta, hacer });
  await esperarMiniaturas();
  assert.equal(pedirMiniatura("c", "https://c.example/", { carpeta, hacer }), undefined);
  await esperarMiniaturas();
  assert.equal(veces, 1);
  assert.ok(!existsSync(join(carpeta, "c.jpg")));
});

test("miniatura: en modo sin internet no se abre ninguna web, y solo valen direcciones http(s)", async () => {
  const { esperarMiniaturas, pedirMiniatura } = await import("./miniatura.js");
  const { modoSinInternet } = await import("./github.js");
  let veces = 0;
  const hacer = async () => { veces++; };
  const antes = modoSinInternet();
  modoSinInternet(true);
  try {
    pedirMiniatura("d", "https://d.example/", { carpeta, hacer });
  } finally {
    modoSinInternet(antes);
  }
  pedirMiniatura("e", "file:///etc/passwd", { carpeta, hacer });
  await esperarMiniaturas();
  assert.equal(veces, 0);
});

test("miniatura: la foto de verdad sale de abrir la página en un navegador (servidor local)", async () => {
  const { fotografiar } = await import("./miniatura.js");
  const { createServer } = await import("node:http");
  const s = createServer((_q, r) => r.setHeader("content-type", "text/html").end("<h1>Hola</h1>")).listen(0, "127.0.0.1");
  await new Promise((ok) => s.once("listening", ok));
  try {
    const archivo = join(carpeta, "real.jpg");
    await fotografiar(`http://127.0.0.1:${(s.address() as AddressInfo).port}/`, archivo);
    assert.deepEqual([...readFileSync(archivo).subarray(0, 2)], [0xff, 0xd8], "es un JPG");
  } finally {
    s.close();
  }
});

test("fotos de las portadas: solo se hacen con la app encendida de verdad, nunca en las pruebas", async () => {
  const { esperarMiniaturas, pedirMiniatura } = await import("./miniatura.js");
  const carpeta = mkdtempSync(join(tmpdir(), "foto-"));
  assert.equal(pedirMiniatura("z", "https://z.example/", { carpeta }), undefined);
  await esperarMiniaturas();
  assert.equal(existsSync(join(carpeta, "z.jpg.nueva")) || existsSync(join(carpeta, "z.jpg")), false);
});
