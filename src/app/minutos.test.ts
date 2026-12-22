// Ronda 5, mejora 4: los minutos de GitHub Actions del mes, para no enterarse por un correo.
import { test } from "node:test";
import assert from "node:assert/strict";
import { avisoMinutos, minutosDeEjecuciones } from "./minutos.js";

test("minutosDeEjecuciones: suma las del mes, cada una redondeada al minuto hacia arriba (como cobra GitHub)", () => {
  const run = (inicio: string, fin: string, name = "Guardián") => ({ name, created_at: inicio, run_started_at: inicio, updated_at: fin });
  const m = minutosDeEjecuciones([
    run("2026-12-12T10:00:00Z", "2026-12-12T10:00:20Z"), // 20 s → 1 min
    run("2026-12-11T10:00:00Z", "2026-12-11T12:00:00Z", "Comprobar"), // colgada 2 h → 120
    run("2026-11-30T10:00:00Z", "2026-11-30T10:05:00Z"), // del mes pasado: no cuenta
  ], "2026-12");
  assert.deepEqual(m, { total: 121, porFlujo: { Guardián: 1, Comprobar: 120 } });
});

test("avisoMinutos: a partir del 80 % de los 2.000 minutos gratis, avisa", () => {
  assert.equal(avisoMinutos(1000), undefined);
  assert.match(avisoMinutos(1800)!, /90 %/);
});

test("minutosDeEjecuciones: en un repositorio público no se gasta nada (GitHub no los cuenta)", () => {
  const run = { name: "Comprobar", created_at: "2026-12-12T10:00:00Z", run_started_at: "2026-12-12T10:00:00Z", updated_at: "2026-12-12T10:05:00Z" };
  assert.deepEqual(minutosDeEjecuciones([run], "2026-12", true), { total: 0, porFlujo: {} });
});

test("los minutos de Dependabot salen juntos y con un nombre que se entiende", () => {
  const r = (name: string) => ({ name, created_at: "2026-12-17T10:00:00Z", run_started_at: "2026-12-17T10:00:00Z", updated_at: "2026-12-17T10:01:00Z" });
  const m = minutosDeEjecuciones([r("github_actions in /. - Update #1796894427"), r("npm_and_yarn in /. - Update #17")], "2026-12");
  assert.deepEqual(m.porFlujo, { "Actualizaciones de piezas": 2 });
});
