// Pruebas de las piezas del diseño: la puerta, la tira de cambios, lo que se enseña primero y el menú lateral.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import type { Paso } from "./github.js";
import { cambiosRecientes, frenadosAhora, type EstadoWeb } from "./estado.js";
import { puerta, tira } from "./puerta.js";
import { html, pagina } from "./vista.js";
import { crearServidor } from "./servidor.js";

const paso = (id: number, estado: Paso["estado"], fecha: string, cambios: { campo: string; antes: string; despues: string }[] = []): Paso => ({
  id, estado, fecha, url: "https://github.com/a/b", rama: "contenido", titulo: `cambio ${id}`, autor: "Ana", segundos: 60,
  resultado: { version: 1, web: "w", fecha, veredicto: estado === "frenado" ? "frenado" : "publicado", cambios, nuevas: [], borradas: [], fotosNuevas: [], fotosBorradas: [], avisos: [], segundos: 60 },
});
const web = (id: string, pasos: Paso[]): EstadoWeb => ({ web: { id, nombre: id, tipo: "cliente" }, pasos, reglas: 0, instalar: false, frase: "", detalle: "", tono: "bien" });

test("frenadosAhora: solo las webs cuyo último cambio está frenado", () => {
  const a = web("a", [paso(2, "frenado", "2026-12-11"), paso(1, "publicado", "2026-12-10")]);
  const arreglada = web("b", [paso(4, "publicado", "2026-12-11"), paso(3, "frenado", "2026-12-10")]);
  assert.deepEqual(frenadosAhora([a, arreglada, web("c", [])]).map(({ e, p }) => [e.web.id, p.id]), [["a", 2]]);
});

test("cambiosRecientes: junta los de todas las webs, del más nuevo al más viejo", () => {
  const a = web("a", [paso(1, "publicado", "2026-12-11T10:00:00Z")]);
  const b = web("b", [paso(3, "frenado", "2026-12-11T12:00:00Z"), paso(2, "publicado", "2026-12-11T08:00:00Z"), paso(9, "en-curso", "2026-12-11T13:00:00Z")]);
  assert.deepEqual(cambiosRecientes([a, b], 2).map(({ p }) => p.id), [3, 1]);
});

test("puerta: lo frenado no pasa y la web sigue con lo de antes", () => {
  const h = String(puerta(paso(1, "frenado", "2026-12-11", [{ campo: "Correo", antes: "«viejo»", despues: "<img>" }])));
  assert.match(h, /puerta-frenado/);
  assert.match(h, /El cliente quería poner.*&lt;img&gt;.*En la web sigue.*«viejo»/s);
  assert.doesNotMatch(h, /<img>/);
});

test("puerta: lo publicado pasa y se ve en la web", () => {
  const h = String(puerta(paso(1, "publicado-con-avisos", "2026-12-11", [{ campo: "Teléfono", antes: "«1»", despues: "«2»" }])));
  assert.match(h, /puerta-pasa/);
  assert.match(h, /El cliente tenía.*«1».*En la web ahora.*«2»/s);
});

test("puerta: sin cambios que enseñar, o sin terminar, no hay puerta", () => {
  assert.equal(String(puerta(paso(1, "frenado", "2026-12-11"))), "");
  assert.equal(String(puerta(paso(1, "en-curso", "2026-12-11", [{ campo: "x", antes: "a", despues: "b" }]))), "");
});

test("tira: un trazo por cambio, del más viejo al más nuevo, y se lee sin ver los colores", () => {
  const h = String(tira([paso(2, "frenado", "2026-12-11"), paso(1, "publicado", "2026-12-10")]));
  assert.match(h, /aria-label="2 cambios revisados, 1 frenado"/);
  assert.match(h, /tira-bien.*tira-mal/s);
  assert.match(String(tira([])), /Sin cambios todavía/);
});

test("menú lateral: salen las webs vigiladas y se marca la que se está viendo", () => {
  const h = pagina({ titulo: "x", seccion: "webs", webId: "victorcorts", cuerpo: html`` });
  assert.match(h, /href="\/web\/victorcorts" aria-current="page"/);
  assert.match(h, /href="\/web\/guardian-prueba"/);
  assert.doesNotMatch(h, /href="\/web\/ajat-mairie"/); // las del experimento no se vigilan
});

test("página que no existe: se puede volver", async () => {
  const s = crearServidor().listen(0, "127.0.0.1");
  await new Promise((ok) => s.once("listening", ok));
  try {
    const r = await fetch(`http://127.0.0.1:${(s.address() as AddressInfo).port}/no-existe`);
    assert.equal(r.status, 404);
    assert.match(await r.text(), /class="boton[^"]*" href="\/">Volver a Mis webs/);
  } finally {
    s.close();
  }
});

test("cuantos: el número con la palabra en singular o plural («1 frenado», «4 publicados»)", async () => {
  const { cuantos } = await import("./vista.js");
  assert.equal(cuantos(1, "frenado", "frenados"), "1 frenado");
  assert.equal(cuantos(0, "frenado", "frenados"), "0 frenados");
  assert.equal(cuantos(4, "fallo más", "fallos más"), "4 fallos más");
});

test("ficha: las cifras de fallos llevan a «Fallos y reglas» (sin un enlace suelto debajo)", async () => {
  const { modoSinInternet } = await import("./github.js");
  const antes = modoSinInternet();
  modoSinInternet(true); // no hace falta GitHub: la web del experimento tiene sus resultados en el disco
  const s = crearServidor().listen(0, "127.0.0.1");
  await new Promise((ok) => s.once("listening", ok));
  try {
    const h = await (await fetch(`http://127.0.0.1:${(s.address() as AddressInfo).port}/web/ajat-mairie`)).text();
    assert.match(h, /<a class="cifra cifra-enlace" href="\/web\/ajat-mairie\/informe">/);
    assert.doesNotMatch(h, /<p><a href="\/web\/ajat-mairie\/informe">Ver los fallos y las reglas<\/a><\/p>/);
  } finally {
    s.close();
    modoSinInternet(antes);
  }
});

test("mayuscula: «Qué hacer: Pon…» empieza siempre en mayúscula, venga como venga del Guardián", async () => {
  const { mayuscula } = await import("./vista.js");
  assert.equal(mayuscula("pon espacios"), "Pon espacios");
  assert.equal(mayuscula("«Título» corto"), "«Título» corto");
  assert.equal(mayuscula(""), "");
});

test("Probar: el resultado se enseña con la puerta, los avisos y el correo plegado", async () => {
  const { resultadoPrueba } = await import("./paginas/anadir.js");
  const r = paso(1, "frenado", "2026-12-12", [{ campo: "Inicio › Título", antes: "«Hola»", despues: "«Holaaaaaaaaaaaaaaaaaaaaaaaaaaa»" }]).resultado!;
  r.avisos.push({ grave: true, donde: "Inicio › Título", que: "se sale de la pantalla en el móvil", hacer: "acórtalo" });
  const h = String(resultadoPrueba(r));
  assert.match(h, /El Guardián lo frenaría/);
  assert.match(h, /class="puerta puerta-frenado"/);
  assert.match(h, /<strong>Qué hacer:<\/strong> Acórtalo\./);
  assert.match(h, /<details class="plegado"><summary>El correo que recibiría el cliente<\/summary>[^]*srcdoc="[^"]*Tu cambio no se ha publicado/);
  const bien = String(resultadoPrueba({ ...r, veredicto: "publicado", avisos: [] }));
  assert.match(bien, /no recibiría ningún correo/);
  assert.match(bien, /Se publicaría/);
  assert.match(bien, /puerta-pasa/);
});

test("agruparAvisos: el mismo aviso en varias páginas sale una vez, con los sitios juntos", async () => {
  const { agruparAvisos } = await import("./aviso.js");
  const a = (que: string, grave = true) => ({ grave, donde: "Correo", que, hacer: "vuelve a elegir la foto" });
  const g = agruparAvisos([a("enlaza algo que no existe (a.html → x)"), a("hay código"), a("enlaza algo que no existe (b.html → x)"), a("enlaza algo que no existe (c.html → x)"), a("enlaza algo que no existe (d.html → x)"), a("enlaza algo que no existe (e.html → x)")]);
  assert.equal(g.length, 2);
  assert.equal(g[0].que, "enlaza algo que no existe (a.html → x; b.html → x; c.html → x y 2 más)");
  assert.equal(g[1].que, "hay código");
  assert.equal(agruparAvisos([a("uno (x)")])[0].que, "uno (x)");
});

test("menú lateral: el último estado de cada web se guarda en disco (tras arrancar, los puntos ya salen de color)", async () => {
  const { apuntarTono, ARCHIVO_TONOS, ultimoTono } = await import("./vista.js");
  const { readFileSync } = await import("node:fs");
  apuntarTono("web-de-prueba-tonos", "mal");
  try {
    assert.equal(ultimoTono.get("web-de-prueba-tonos"), "mal");
    assert.equal(JSON.parse(readFileSync(ARCHIVO_TONOS, "utf-8"))["web-de-prueba-tonos"], "mal");
  } finally {
    apuntarTono("web-de-prueba-tonos", undefined);
  }
});

test("letras: Bricolage Grotesque en títulos y cifras (la eligió Marcos el 13-12-2026), Figtree en el texto y Geist Mono en el código; todas servidas por la app, sin internet", async () => {
  const p = pagina({ titulo: "x", seccion: "webs", cuerpo: html`` });
  assert.match(p, /\/estatico\/fuentes\/bricolage-grotesque\.woff2/);
  const s = crearServidor().listen(0, "127.0.0.1");
  await new Promise((ok) => s.once("listening", ok));
  try {
    const base = `http://127.0.0.1:${(s.address() as AddressInfo).port}`;
    const css = await (await fetch(`${base}/estatico/estilos.css`)).text();
    for (const [familia, archivo] of [["Figtree", "figtree"], ["Bricolage Grotesque", "bricolage-grotesque"], ["Geist Mono", "geist-mono"]]) {
      assert.match(css, new RegExp(`font-family: "${familia}"`));
      assert.equal((await fetch(`${base}/estatico/fuentes/${archivo}.woff2`)).status, 200, archivo);
    }
  } finally {
    s.close();
  }
});

// ── 13-12-2026: iconos de estado en vez de puntos, inicial y repositorio de cada web, resumen arriba ──
test("punto: cada estado es un icono con forma propia (no solo color), que el lector de pantalla se salta", async () => {
  const { punto } = await import("./vista.js");
  const bien = String(punto("bien")), mal = String(punto("mal")), aviso = String(punto("aviso")), neutro = String(punto("neutro"));
  for (const h of [bien, mal, aviso, neutro]) { assert.match(h, /^<svg class="punto punto-/); assert.match(h, /aria-hidden="true"/); }
  assert.equal(new Set([bien, mal, aviso, neutro].map((h) => h.replace(/class="[^"]*"/, ""))).size, 4, "cuatro dibujos distintos");
  assert.match(String(punto("hueco")), /punto-hueco/);
});

test("tira: siempre 20 huecos (como un monitor de webs); los que no tienen cambio, vacíos", () => {
  const h = String(tira([paso(2, "frenado", "2026-12-11"), paso(1, "publicado", "2026-12-10")]));
  assert.equal(h.match(/<i /g)?.length, 20);
  assert.equal(h.match(/tira-hueco/g)?.length, 18);
  assert.match(h, /tira-hueco.*tira-bien.*tira-mal/s, "los vacíos a la izquierda, lo más nuevo a la derecha");
  const vacia = String(tira([]));
  assert.equal(vacia.match(/tira-hueco/g)?.length, 20);
  assert.match(vacia, /aria-label="Sin cambios todavía"/);
});

test("fila de una web: su inicial, su repositorio de GitHub y el estado en una etiqueta", async () => {
  const { filaWeb } = await import("./paginas/webs.js");
  const e: EstadoWeb = { ...web("victorcorts", []), web: { id: "victorcorts", nombre: "Víctor Corts", tipo: "cliente", repo: "Ana/WebVictor" }, frase: "Guardián activo" };
  const h = String(filaWeb(e));
  assert.match(h, /<span class="inicial" aria-hidden="true">V<\/span>/);
  assert.match(h, /Ana\/WebVictor/);
  assert.match(h, /class="estado estado-bien"><svg class="punto punto-bien"[^]*Guardián activo<\/span>/);
});

test("Mis webs: si todo va bien, un resumen arriba con las webs vigiladas, los cambios de la semana y lo pendiente", async () => {
  const { resumenDelDia } = await import("./paginas/webs.js");
  const hace = (dias: number) => new Date(Date.now() - dias * 864e5).toISOString();
  const a: EstadoWeb = { ...web("a", [paso(3, "publicado", hace(1)), paso(2, "publicado", hace(3)), paso(1, "frenado", hace(20))]), repo: { guardianInstalado: true } as EstadoWeb["repo"] };
  const h = String(resumenDelDia([a], 8));
  assert.match(h, /class="resumen-estado resumen-bien"/);
  assert.match(h, /Todo en orden/);
  assert.match(h, /<b>1<\/b>\s*web vigilada/);
  assert.match(h, /<b>2<\/b>\s*cambios esta semana/);
  assert.match(h, /href="\/pendiente"><b>8<\/b>\s*por mejorar/);
  assert.match(h, /data-avisos/, "el botón de avisos del ordenador sigue estando");
});

test("Mis webs: si una web no se puede leer o la publicada falla, no se dice «Todo en orden»", async () => {
  const { resumenDelDia } = await import("./paginas/webs.js");
  const bien: EstadoWeb = { ...web("a", []), repo: { guardianInstalado: true } as EstadoWeb["repo"] };
  const sinLeer: EstadoWeb = { ...web("b", []), errorGitHub: "GitHub no responde (error 502)" };
  const h = String(resumenDelDia([bien, sinLeer]));
  assert.doesNotMatch(h, /Todo en orden/);
  assert.match(h, /resumen-aviso/);
  assert.match(h, /No se puede ver [^]*GitHub no responde/);
  const caida = String(resumenDelDia([bien], 0, [{ e: bien, porque: "no se abre" }]));
  assert.doesNotMatch(caida, /Todo en orden/);
  assert.match(caida, /resumen-mal/);
  assert.match(caida, /La web publicada [^]*falla[^]*No se abre/);
});

test("iconos del menú: salen del arco del logo y cada uno tiene su dibujo", async () => {
  const { ARCO } = await import("./iconos.js");
  const h = pagina({ titulo: "x", seccion: "webs", cuerpo: html`` });
  const menu = h.slice(h.indexOf('<nav class="menu"'), h.indexOf("</nav>", h.indexOf('<nav class="menu"')));
  const iconos = menu.match(/<svg class="icono"[^]*?<\/svg>/g) ?? [];
  assert.equal(iconos.length, 5);
  assert.equal(new Set(iconos).size, 5, "cinco dibujos distintos");
  assert.ok(iconos.some((i) => i.includes(ARCO.slice(0, 40))), "usan el arco del logo");
});

test("«Todo en orden» lleva el logo (el Guardián vigilando), no un escudo de catálogo", async () => {
  const { resumenDelDia } = await import("./paginas/webs.js");
  const { ARCO } = await import("./iconos.js");
  const a: EstadoWeb = { ...web("a", []), repo: { guardianInstalado: true } as EstadoWeb["repo"] };
  const h = String(resumenDelDia([a]));
  assert.ok(h.includes(ARCO.slice(0, 40)));
  assert.doesNotMatch(h, /M12 3l7 3/);
});

test("consejos de diseño del Obsidian (13-12-2026): móvil, ratón, profundidad y tablas", () => {
  const css = readFileSync(new URL("./estatico/estilos.css", import.meta.url), "utf-8");
  assert.match(css, /100dvh/, "alturas con dvh (100vh falla en Safari)");
  assert.match(css, /touch-action: manipulation/, "tocar rápido no hace zoom");
  assert.match(css, /@media \(pointer: coarse\)[^}]*input[^}]*font-size: 16px/, "campos a 16 px en el móvil (si no, el iPhone hace zoom)");
  assert.match(css, /@media \(hover: none\)/, "los efectos de ratón no se quedan pegados en el móvil");
  assert.match(css, /overscroll-behavior: contain/);
  assert.match(css, /scroll-margin-top/);
  assert.match(css, /text-wrap: pretty/);
  assert.match(css, /\.web \.barra-doble i:not\(\.con-reglas\)[^}]*color-mix/, "en tablas, el lima rebajado");
  assert.doesNotMatch(css, /brotar \{ from \{ transform: scale\(0\)/, "nada entra desde escala 0");
});

test("los avisos que se van solos esperan si el ratón está encima o la pestaña está oculta, y el botón de avisos no salta de línea", () => {
  const js = readFileSync(new URL("./estatico/app.js", import.meta.url), "utf-8");
  assert.match(js, /mouseenter/);
  assert.match(js, /document\.hidden/);
  assert.doesNotMatch(js, /Avisarme en el ordenador si se frena algo/);
});

test("Pendiente: el bloque de arriba va del color de lo más urgente", async () => {
  const { resumenPendiente } = await import("./paginas/bandeja.js");
  assert.match(String(resumenPendiente(1, 2, 3)), /resumen-mal[^]*1 cosa para ahora/);
  assert.match(String(resumenPendiente(0, 2, 3)), /resumen-aviso[^]*Nada urgente/);
  assert.match(String(resumenPendiente(0, 0, 3)), /resumen-bien[^]*Nada urgente/);
});

test("Mis webs: una web a la que solo falta dar permiso no parece un fallo, pero tampoco se da por buena", async () => {
  const { resumenDelDia, tarjetaWeb } = await import("./paginas/webs.js");
  const bien: EstadoWeb = { ...web("a", []), repo: { guardianInstalado: true } as EstadoWeb["repo"] };
  const sinPermiso: EstadoWeb = { ...web("b", []), errorGitHub: "GitHub no encuentra «a/b»", sinPermiso: true, tono: "neutro", frase: "Sin conectar", detalle: "Falta un paso" };
  const h = String(resumenDelDia([bien, sinPermiso]));
  assert.match(h, /resumen-bien/);
  assert.match(h, /Todo en orden en 1 web</, "solo cuenta las que se ven");
  assert.match(h, /href="\/token"[^]*conectar/i);
  assert.doesNotMatch(String(tarjetaWeb(sinPermiso, [])), /estado-aviso|estado-mal/);
});

test("Pendiente: poner al día, reglas y vistos buenos no son avisos de fallo", async () => {
  const { bloqueFicha, comprobaciones } = await import("./paginas/webs.js");
  const { resumenPendiente } = await import("./paginas/bandeja.js");
  const e = { ...web("a", []), repo: { guardianInstalado: true, ramaContenido: true, ramaPrincipal: "contenido" } as EstadoWeb["repo"], alDia: false, reglas: 44, reglasSinPoner: 26 };
  const salud = comprobaciones(e);
  assert.deepEqual(salud.map((c) => c.tono), ["acento", "bien", "acento"]);
  assert.match(String(bloqueFicha(salud)), /resumen-bien[^]*Todo en orden[^]*2 mejoras/);
  assert.match(String(resumenPendiente(1, 0, 0, [], false)), /resumen-marca[^]*espera/, "un visto bueno: te toca a ti, pero no hay nada roto");
});

test("Pendiente: si una web no se puede leer, lo dice y no sale en verde", async () => {
  const { resumenPendiente } = await import("./paginas/bandeja.js");
  assert.match(String(resumenPendiente(0, 0, 3, ["Tierra Llana"])), /resumen-aviso[^]*No se ha podido mirar Tierra Llana/);
});

test("ficha sin cambios del cliente: el bloque dice lo peor que hay, no solo que está activo", async () => {
  const { bloqueFicha } = await import("./paginas/webs.js");
  const bien = { que: "Guardián", valor: "Al día", tono: "bien" as const };
  assert.match(String(bloqueFicha([bien])), /resumen-bien[^]*Todo en orden/);
  const h = String(bloqueFicha([bien, { que: "La web en internet", valor: "Un enlace ya no funciona", tono: "aviso" }]));
  assert.match(h, /resumen-aviso[^]*Hay 1 cosa que mirar[^]*La web en internet: un enlace ya no funciona/);
  assert.match(String(bloqueFicha([{ que: "La web en internet", valor: "No responde", tono: "mal" }])), /resumen-mal[^]*Algo no funciona/);
});
