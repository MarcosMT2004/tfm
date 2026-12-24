// Pruebas de la mejora 1 de la ronda 6 (2026-12-16): vigilar al vigilante.
import { test } from "node:test";
import assert from "node:assert/strict";
import { cambioSinRevisar, fechaCaducidadToken, problemasDelVigilante } from "./vigilante.js";

const AHORA = new Date("2027-01-20T10:00:00Z");

test("fechaCaducidadToken: lee la cabecera que manda GitHub con cada respuesta", () => {
  assert.equal(fechaCaducidadToken("2027-02-01 12:00:00 UTC")?.toISOString(), "2027-02-01T12:00:00.000Z");
  assert.equal(fechaCaducidadToken("2027-02-01 12:00:00 +0100")?.toISOString(), "2027-02-01T11:00:00.000Z");
  assert.equal(fechaCaducidadToken(null), undefined);
  assert.equal(fechaCaducidadToken("basura"), undefined);
});

test("problemasDelVigilante: todo bien, nada que decir", () => {
  assert.deepEqual(problemasDelVigilante({ ahora: AHORA, vigilancia: { fecha: "2027-01-20T06:01:00Z" }, flujoVigilar: "active", caducaToken: new Date("2027-06-01") }), []);
});

test("problemasDelVigilante: GitHub ha apagado la vigilancia por inactividad (lo más grave)", () => {
  const ps = problemasDelVigilante({ ahora: AHORA, vigilancia: { fecha: "2027-01-02T06:00:00Z" }, flujoVigilar: "disabled_inactivity" });
  assert.equal(ps[0].urgencia, 1);
  assert.match(ps[0].que, /GitHub ha apagado la vigilancia diaria/);
  assert.match(ps[0].hacer, /Actívala/);
  // y no se repite «lleva 18 días sin pasar»: es la misma causa
  assert.equal(ps.length, 1);
});

test("problemasDelVigilante: la vigilancia lleva días sin pasar (y nunca ha pasado)", () => {
  const ps = problemasDelVigilante({ ahora: AHORA, vigilancia: { fecha: "2027-01-17T06:00:00Z" }, flujoVigilar: "active" });
  assert.match(ps[0].que, /La vigilancia diaria lleva 3 días sin pasar/);
  assert.equal(problemasDelVigilante({ ahora: AHORA, vigilancia: { fecha: "2027-01-19T06:00:00Z" }, flujoVigilar: "active" }).length, 0, "ayer sí pasó: bien");
  assert.match(problemasDelVigilante({ ahora: AHORA, flujoVigilar: "active" })[0].que, /todavía no ha pasado nunca/);
});

test("problemasDelVigilante: el token caduca pronto o ya ha caducado", () => {
  const pronto = problemasDelVigilante({ ahora: AHORA, vigilancia: { fecha: "2027-01-20T06:00:00Z" }, caducaToken: new Date("2027-01-29T10:00:00Z") });
  assert.match(pronto[0].que, /Tu clave de GitHub caduca en 9 días/);
  assert.equal(pronto[0].urgencia, 2);
  assert.equal(problemasDelVigilante({ ahora: AHORA, vigilancia: { fecha: "2027-01-20T06:00:00Z" }, caducaToken: new Date("2027-01-21T10:00:00Z") })[0].urgencia, 1, "mañana: urgente");
  assert.equal(problemasDelVigilante({ ahora: AHORA, vigilancia: { fecha: "2027-01-20T06:00:00Z" }, caducaToken: new Date("2027-03-01") }).length, 0);
});

test("cambioSinRevisar: un guardado del panel sin ninguna revisión del Guardián al cabo de 20 minutos", () => {
  const cabeza = { sha: "abc", mensaje: "Update datos/inicio.json (via Pages CMS)", fecha: "2027-01-20T09:00:00Z" };
  assert.match(cambioSinRevisar(cabeza, [{ sha: "zzz" }], "active", AHORA)!, /lleva 60 minutos sin revisar/);
  assert.equal(cambioSinRevisar(cabeza, [{ sha: "abc" }], "active", AHORA), undefined, "ya hay una revisión de ese guardado");
  assert.equal(cambioSinRevisar({ ...cabeza, fecha: "2027-01-20T09:50:00Z" }, [], "active", AHORA), undefined, "hace 10 minutos: todavía puede estar esperando");
  assert.equal(cambioSinRevisar({ ...cabeza, mensaje: "Guardián: redirección" }, [], "active", AHORA), undefined, "lo que sube el propio Guardián no se revisa");
  assert.match(cambioSinRevisar(cabeza, [], "disabled_manually", AHORA)!, /el Guardián está apagado/);
});
