// Pruebas de la bandeja «lo que te toca» (idea 2 de la ronda 4).
import { test } from "node:test";
import assert from "node:assert/strict";
import { pendientes } from "./bandeja.js";
import type { EstadoWeb } from "./estado.js";
import type { Paso } from "./github.js";

const repo = { repo: "yo/web", url: "", privado: true, ramaPrincipal: "contenido", guardianInstalado: true, ramaContenido: true };
const paso = (id: number, estado: Paso["estado"], avisos: { grave: boolean; donde: string; que: string; hacer: string }[] = [], fecha = `2026-12-${10 + id}T10:00:00Z`): Paso => ({
  id, url: "", fecha, rama: "contenido", titulo: "Update datos/a.json (via Pages CMS)", autor: "cliente", estado,
  resultado: { version: 1, web: "Web", fecha, veredicto: estado as any, cambios: [], nuevas: [], borradas: [], fotosNuevas: [], fotosBorradas: [], avisos, segundos: 30 },
});
const web = (o: Partial<EstadoWeb>): EstadoWeb => ({ web: { id: "w", nombre: "Web de Ana", tipo: "cliente", repo: "yo/web" }, repo, pasos: [], reglas: 0, instalar: false, frase: "", detalle: "", tono: "bien", alDia: true, ...o });

test("pendientes: un cambio frenado va el primero; una web al día y sin nada pendiente no sale", () => {
  const ps = pendientes([
    web({ web: { id: "tranquila", nombre: "Tranquila", tipo: "cliente", repo: "yo/t" } }),
    web({ alDia: false }),
    web({ web: { id: "rota", nombre: "Rota", tipo: "cliente", repo: "yo/r" }, pasos: [paso(2, "frenado", [{ grave: true, donde: "Título", que: "se sale", hacer: "acórtalo" }])] }),
  ]);
  assert.equal(ps[0].web.id, "rota");
  assert.equal(ps[0].urgencia, 1);
  assert.match(ps[0].que, /frenado/i);
  assert.ok(ps.some((p) => p.web.id === "w" && /versión nueva/.test(p.que)));
  assert.ok(!ps.some((p) => p.web.id === "tranquila"));
});

test("pendientes: si el último cambio se publicó bien, el frenado de antes ya no cuenta", () => {
  const ps = pendientes([web({ pasos: [paso(3, "publicado"), paso(2, "frenado", [{ grave: true, donde: "x", que: "y", hacer: "z" }])] })]);
  assert.equal(ps.length, 0);
});

test("pendientes: el mismo aviso dos veces en la misma web sugiere poner una regla", () => {
  const av = [{ grave: false, donde: "Novedades › Título", que: "una palabra muy larga se sale", hacer: "acórtala" }];
  const ps = pendientes([web({ pasos: [paso(3, "publicado-con-avisos", av), paso(2, "publicado-con-avisos", av)] })]);
  assert.equal(ps.length, 1);
  assert.match(ps[0].que, /2 veces/);
  assert.equal(ps[0].urgencia, 3);
});

test("pendientes: sin rama «contenido» o con el panel guardando en main, el Guardián no protege nada", () => {
  const ps = pendientes([web({ repo: { ...repo, ramaPrincipal: "main" } })]);
  assert.equal(ps[0].urgencia, 2);
  assert.match(ps[0].que, /sin pasar por el Guardián/);
});

test("pendientes: las reglas sin poner se cuentan mirando el panel de la web (si ya están todas, no sale nada)", () => {
  const resumen = { rompenRealistas: 58 } as any;
  const conReglas = { rompenRealistas: 0 } as any;
  assert.equal(pendientes([web({ resumen, conReglas, reglas: 20, reglasSinPoner: 0 })]).length, 0);
  const ps = pendientes([web({ resumen, conReglas, reglas: 20, reglasSinPoner: 3 })]);
  assert.match(ps[0].que, /3 reglas/);
});

test("pendientes: las ramas viejas que dejó la app se pueden borrar (poco urgente)", () => {
  const ps = pendientes([web({ ramasViejas: ["guardian-actualizar"] })]);
  const p = ps.find((x) => x.que.includes("rama"));
  assert.equal(p?.urgencia, 3);
  assert.deepEqual(p!.accion, { texto: "Borrarlas", ruta: "/web/w/ramas" }); // se arregla desde la propia fila
});

test("pendientes (ronda 6): un cambio delicado que espera tu visto bueno es urgente y lleva al cambio", () => {
  const p = paso(4, "esperando");
  p.resultado!.delicados = ["Carta › Precio: de «12 €» a «15 €»"];
  const ps = pendientes([web({ pasos: [p] })]);
  assert.equal(ps[0].urgencia, 1);
  assert.match(ps[0].que, /Un cambio delicado espera tu visto bueno: Carta › Precio/);
  assert.equal(ps[0].enlace, "/web/w/historial?cambio=4");
});

test("pendientes: seguir guardando sin arreglar lo frenado no es tropezar más veces (mes simulado del 23-12)", () => {
  const av = [{ grave: true, donde: "Eventos «cata»", que: "se ha borrado la foto", hacer: "elige otra" }];
  const tropiezos = (...pasos: Paso[]) => pendientes([web({ pasos })]).filter((p) => /tropezado/.test(p.que)).map((p) => p.que);
  assert.deepEqual(tropiezos(paso(4, "publicado"), paso(3, "frenado", av), paso(2, "frenado", av), paso(1, "frenado", av)), []);
  assert.match(tropiezos(paso(4, "frenado", av), paso(3, "frenado", av), paso(2, "sin-cambios"), paso(1, "frenado", av))[0], /tropezado 2 veces/);
});

test("pendientes (ronda 6): un aviso leve repetido que diste por bueno ya no pide una regla", async () => {
  const { aceptar } = await import("./aceptados.js");
  const { mkdtempSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const leve = { grave: false, donde: "Portada › Foto", que: "se recorta", hacer: "x" };
  const antes = pendientes([web({ pasos: [paso(3, "publicado-con-avisos", [leve]), paso(2, "publicado-con-avisos", [leve])] })]);
  assert.ok(antes.some((p) => /tropezado 2 veces/.test(p.que)));
  process.env.GUARDIAN_ACEPTADOS = join(mkdtempSync(join(tmpdir(), "acept-")), "a.json");
  aceptar("w", leve, process.env.GUARDIAN_ACEPTADOS);
  assert.ok(!pendientes([web({ pasos: [paso(3, "publicado-con-avisos", [leve]), paso(2, "publicado-con-avisos", [leve])] })]).some((p) => /tropezado/.test(p.que)));
  delete process.env.GUARDIAN_ACEPTADOS;
});

// 22-12: Marcos abrió «lo de ahora» y la ficha le dijo «Todo en orden». Cada cosa se arregla donde se ve.
const sinRevisar = { urgencia: 1 as const, que: "2 cambios del cliente se publicaron sin revisar", hacer: "Actualiza", enlace: "/web/w#por-hacer", arreglo: "guardian" as const };

test("pendientes: nada lleva a la ficha «a secas»: o se arregla desde la fila o abre el sitio exacto", () => {
  const av = [{ grave: false, donde: "Novedades › Título", que: "se sale", hacer: "acórtala" }];
  const ps = pendientes([
    web({ alDia: false, ramasViejas: ["guardian-reglas"], reglas: 9, reglasSinPoner: 3, pendientesExtra: [sinRevisar], pasos: [paso(3, "publicado-con-avisos", av), paso(2, "publicado-con-avisos", av)] }),
    web({ alDia: false }),
  ]);
  for (const p of ps) assert.ok(p.accion || /[#?]|\/reglas$/.test(p.enlace) || /^https:/.test(p.enlace), `${p.que} → ${p.enlace}`);
  assert.equal(ps.find((p) => /tropezado/.test(p.que))!.enlace, "/web/w/historial?cambio=3"); // el último en el que pasó
  assert.equal(ps.find((p) => /reglas propuestas/.test(p.que))!.enlace, "/web/w/reglas");
});

test("pendientes: si el arreglo es actualizar el Guardián, sale una sola vez, con su botón", () => {
  const ps = pendientes([web({ alDia: false, pendientesExtra: [sinRevisar] })]);
  assert.equal(ps.length, 1);
  assert.equal(ps[0].urgencia, 1);
  assert.deepEqual(ps[0].accion, { texto: "Actualizar el Guardián", ruta: "/web/w/guardian" });
});

test("pendientes: con la propuesta ya abierta, lo que falta es aceptarla y el botón lleva a ella", () => {
  const url = "https://github.com/yo/web/pull/9";
  for (const extra of [undefined, [sinRevisar]]) {
    const [p] = pendientes([web({ alDia: false, propuestaGuardian: url, pendientesExtra: extra })]);
    assert.equal(p.accion, undefined);
    assert.equal(p.enlace, "/web/w/propuesta/9");
    assert.match(p.hacer, /solo falta aceptarla/);
  }
});

test("filaPendiente: con arreglo directo, el botón manda el formulario; si no, es un enlace", async () => {
  const { filaPendiente } = await import("./paginas/bandeja.js");
  const base = { tono: "mal" as const, de: "Ana", que: "algo", hacer: "arréglalo", enlace: "/web/w#por-hacer" };
  assert.match(String(filaPendiente({ ...base, accion: { texto: "Actualizar el Guardián", ruta: "/web/w/guardian" } })), /<form method="post" action="\/web\/w\/guardian">[^]*Actualizar el Guardián/);
  assert.doesNotMatch(String(filaPendiente(base)), /<form/);
});

test("ficha: arriba sale lo que hay que arreglar, y con algo pendiente de ahora nunca pone «Todo en orden»", async () => {
  const { porHacer } = await import("./paginas/resumen.js");
  const rojo = String(porHacer(web({ alDia: false, pendientesExtra: [sinRevisar] }), []));
  assert.match(rojo, /id="por-hacer"[^]*resumen-mal[^]*1 cosa que arreglar[^]*sin revisar[^]*Actualizar el Guardián/);
  assert.doesNotMatch(rojo, /Todo en orden/);
  const mejora = String(porHacer(web({ alDia: false }), [{ que: "La web en internet", valor: "Funciona", tono: "bien" }]));
  assert.match(mejora, /resumen-bien[^]*Todo en orden[^]*1 mejora[^]*Actualizar el Guardián/);
  assert.doesNotMatch(String(porHacer(web({}), [])), /class="tareas"/);
});

test("Mis webs: con algo de «ahora», arriba se dice qué es y no «Todo en orden»", async () => {
  const { resumenDelDia } = await import("./paginas/webs.js");
  const h = String(resumenDelDia([web({ alDia: false, pendientesExtra: [sinRevisar] })]));
  assert.doesNotMatch(h, /Todo en orden/);
  assert.match(h, /resumen-mal[^]*href="\/pendiente"[^]*Web de Ana[^]*sin revisar[^]*Actualizar el Guardián/);
});

// Ronda 16: el número del menú son cosas por hacer, no mejoras; y una sola fila para actualizar varias webs.
test("contarPendientes: las mejoras no cuentan en el número del menú", async () => {
  const { contarPendientes } = await import("./bandeja.js");
  assert.deepEqual(contarPendientes([{ urgencia: 3 }, { urgencia: 2 }], [{ urgencia: 1 }]), [2, true]);
  assert.deepEqual(contarPendientes([{ urgencia: 3 }]), [0, false]);
  assert.deepEqual(contarPendientes([], [{ urgencia: 3, tono: "acento" }]), [1, false]); // lo de hoy con un cliente
  // una propuesta por aceptar sale en «Se puede mejorar»: el menú decía 4 y la pantalla «2 cosas para ahora»
  assert.deepEqual(contarPendientes([{ urgencia: 1 }, { urgencia: 3, tono: "acento" }]), [1, true]);
});

test("Pendiente: la versión nueva del Guardián en varias webs es una fila con un botón por web", async () => {
  const { filasDeMejoras } = await import("./paginas/bandeja.js");
  const ps = pendientes([web({ alDia: false }), web({ alDia: false, ramasViejas: ["guardian-reglas"] })]);
  const filas = filasDeMejoras(ps).map(String);
  assert.equal(filas.length, 2);
  assert.match(filas[0], /2 webs[^]*versión nueva[^]*<form[^]*<form/);
  assert.equal(filasDeMejoras(pendientes([web({ alDia: false })])).length, 1);
});

test("Pendiente: la franja de arriba no repite las cuentas de cada grupo", async () => {
  const { resumenPendiente } = await import("./paginas/bandeja.js");
  const h = String(resumenPendiente(0, 2));
  assert.match(h, /hay 2 cosas por hacer/);
  assert.doesNotMatch(h, /resumen-cifras/);
});

test("Guardián instalado: su pestaña dice si está al día y, si no, trae el botón", async () => {
  const { guardianPuesto } = await import("./paginas/guardian.js");
  const vieja = web({ alDia: false });
  assert.match(String(guardianPuesto(vieja.web, vieja)), /versión nueva[^]*action="\/web\/w\/guardian"/);
  const buena = web({ alDia: true });
  assert.match(String(guardianPuesto(buena.web, buena)), /está al día/);
  assert.doesNotMatch(String(guardianPuesto(buena.web, buena)), /<form/);
});

test("Deshacer: enseña lo que pone hoy y lo que volvería a poner", async () => {
  const { queVuelve } = await import("./paginas/cambio.js");
  const p = paso(4, "publicado");
  p.resultado!.cambios = [{ campo: "Carta › Precio", antes: "12 €", despues: "" } as any];
  assert.match(String(queVuelve(p)), /\(vacío\)[^]*volvería a[^]*12 €/);
});

test("pendientes: si el cliente ha guardado algo después y se está revisando, el visto bueno de antes no se pide (no publicaría nada)", () => {
  const de = (pasos: Paso[]) => pendientes([web({ pasos })]).filter((p) => /visto bueno/.test(p.que)).length;
  assert.equal(de([paso(4, "esperando")]), 1);
  assert.equal(de([paso(5, "en-curso"), paso(4, "esperando")]), 0);
});
