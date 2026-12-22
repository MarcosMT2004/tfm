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
  assert.match(ps[0].que, /no pasa por el Guardián/);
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
  assert.match(p!.enlace, /#ramas$/);
});

test("pendientes (ronda 6): un cambio delicado que espera tu visto bueno es urgente y lleva al cambio", () => {
  const p = paso(4, "esperando");
  p.resultado!.delicados = ["Carta › Precio: de «12 €» a «15 €»"];
  const ps = pendientes([web({ pasos: [p] })]);
  assert.equal(ps[0].urgencia, 1);
  assert.match(ps[0].que, /Un cambio delicado espera tu visto bueno: Carta › Precio/);
  assert.equal(ps[0].enlace, "/web/w/historial?cambio=4");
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
