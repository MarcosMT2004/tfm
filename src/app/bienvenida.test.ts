// La primera pantalla de quien abre la app sin ninguna web (24-12): qué hace, una prueba y los pasos para usarla.
import { test } from "node:test";
import assert from "node:assert/strict";
import { bienvenida } from "./paginas/bienvenida.js";
import { paginaDemo } from "./paginas/demo.js";

test("sin webs: dice qué hace, enseña la web rota y la buena, y deja probarlo antes de conectar nada", () => {
  const h = String(bienvenida(false));
  assert.match(h, /no se publica/);
  assert.equal(h.match(/<iframe/g)?.length, 2);
  assert.ok(h.indexOf("/herramientas/demo?") < h.indexOf('href="/token"'), "primero se prueba; lo de GitHub, después");
  assert.match(h, /Pages CMS/, "dice para qué webs sirve antes de que pierda el tiempo");
});

test("sin webs: el paso de GitHub sale hecho si ya está conectado", () => {
  assert.doesNotMatch(String(bienvenida(false)), /data-hecho/);
  const h = String(bienvenida(true));
  assert.match(h, /data-hecho/);
  assert.doesNotMatch(h, /class="boton[^"]*" href="\/token"/);
});

test("la prueba llega con el destrozo ya puesto, y uno que no existe no hace nada", () => {
  assert.match(paginaDemo(undefined, undefined, "foto"), /<option value="\/img\/subidas\/IMG_2041\.jpg" selected>/);
  assert.match(paginaDemo(undefined, undefined, "nada"), /<option value="\/img\/subidas\/bodegon\.jpg" selected>/);
});
