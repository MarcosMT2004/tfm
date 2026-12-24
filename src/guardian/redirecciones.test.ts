// Pruebas de la idea 3 (npm test): si una página cambia de dirección, los enlaces ya compartidos no se rompen.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { anadirRedirecciones, avisosDeRedirecciones, emparejar, urlDePagina, sinLasQueBorro } from "./redirecciones.js";
import { paginasHtml } from "../cliente-torpe/metamorficas.js";

test("urlDePagina: la dirección que se comparte de cada archivo generado", () => {
  assert.equal(urlDePagina("decouvrir/environs/index.html"), "/decouvrir/environs/");
  assert.equal(urlDePagina("index.html"), "/");
  assert.equal(urlDePagina("aviso-legal.html"), "/aviso-legal.html");
});

const web = (o: Record<string, string>) => new Map(Object.entries(o));

test("emparejar: una página que desaparece y otra nueva con casi el mismo texto es un cambio de nombre", () => {
  const antes = web({ "index.html": "Inicio", "obras/azul/index.html": "Obra azul óleo sobre lienzo de 2024 en la sala grande", "obras/roja/index.html": "Obra roja acuarela" });
  const despues = web({ "index.html": "Inicio", "obras/azul-2026/index.html": "Obra azul óleo sobre lienzo de 2026 en la sala grande", "contacto/index.html": "Escríbeme" });
  assert.deepEqual(emparejar(antes, despues), [
    { de: "/obras/azul/", a: "/obras/azul-2026/" },
    { de: "/obras/roja/", a: undefined }, // borrada: no hay otra parecida
  ]);
});

test("anadirRedirecciones: escribe «_redirects» (Netlify y Cloudflare) sin repetir líneas", () => {
  const dir = mkdtempSync(join(tmpdir(), "redir-"));
  writeFileSync(join(dir, "_redirects"), "/vieja /nueva 301\n");
  const nuevas = anadirRedirecciones(dir, "_redirects", [{ de: "/vieja", a: "/nueva" }, { de: "/obras/azul/", a: "/obras/azul-2026/" }, { de: "/borrada/", a: undefined }]);
  assert.deepEqual(nuevas, ["/obras/azul/ /obras/azul-2026/ 301"]);
  assert.equal(readFileSync(join(dir, "_redirects"), "utf-8"), "/vieja /nueva 301\n/obras/azul/ /obras/azul-2026/ 301\n");
});

test("avisosDeRedirecciones: avisa sin frenar y dice si la redirección ya está puesta", () => {
  const pares = [{ de: "/obras/azul/", a: "/obras/azul-2026/" }, { de: "/obras/roja/", a: undefined }];
  const [cambio, borrada] = avisosDeRedirecciones(pares, true);
  assert.equal(cambio.grave, false);
  assert.match(cambio.que, /ahora está en «\/obras\/azul-2026\/»/);
  assert.match(cambio.hacer, /ya se ha añadido/);
  assert.match(borrada.que, /ya no existe/);
  assert.match(avisosDeRedirecciones(pares, false)[0].hacer, /\/obras\/azul\/ \/obras\/azul-2026\/ 301/);
});

test("avisosDeRedirecciones: una página que desaparece sin haber borrado nada se señala aparte (caso de Ajat: «draft» la oculta)", () => {
  const pares = [{ de: "/mentions-legales/", a: undefined }];
  const [a] = avisosDeRedirecciones(pares, false, false);
  assert.equal(a.grave, false); // decidido por Marcos (2026-12-11): un dato oculto perdido solo avisa
  assert.match(a.que, /ha desaparecido de la web aunque no has borrado nada/);
  assert.match(a.hacer, /borrador|oculta/);
  // si el cliente sí borró una entrada, es lo esperado: el aviso de siempre
  assert.match(avisosDeRedirecciones(pares, false, true)[0].que, /^ya no existe/);
});

test("anadirRedirecciones: en GitHub Pages (sin «_redirects») deja una página que lleva a la nueva", () => {
  const dir = mkdtempSync(join(tmpdir(), "redir-gh-"));
  const nuevas = anadirRedirecciones(dir, "public/", [{ de: "/decouvrir/environs/", a: "/decouvrir/alentours/" }, { de: "/aviso.html", a: "/legal/" }]);
  assert.deepEqual(nuevas, ["public/decouvrir/environs/index.html", "public/aviso.html"]);
  const html = readFileSync(join(dir, "public/decouvrir/environs/index.html"), "utf-8");
  // enlace relativo: funciona aunque la web esté en una subcarpeta (GitHub Pages de proyecto)
  assert.match(html, /<meta http-equiv="refresh" content="0; url=..\/alentours\/">/);
  assert.match(readFileSync(join(dir, "public/aviso.html"), "utf-8"), /url=legal\/"/);
});

test("emparejar: una página nueva solo puede ser el nuevo nombre de UNA vieja (la más parecida); la otra está borrada", () => {
  // en una web real, el menú y el pie son la mayor parte del texto de cada página
  const menu = "Inicio Obras Exposiciones Sobre mí Contacto Aviso legal Política de privacidad Cookies Instagram Facebook Todos los derechos reservados Hecho en Valencia";
  const antes = new Map([
    ["obras/azul/index.html", `${menu} Azul marino óleo sobre lienzo 2024`],
    ["obras/rojo/index.html", `${menu} Rojo pasión acrílico 2023`],
  ]);
  const despues = new Map([["obras/azul-marino/index.html", `${menu} Azul marino óleo sobre lienzo 2024`]]);
  const pares = emparejar(antes, despues);
  assert.deepEqual(pares.find((p) => p.de === "/obras/azul/"), { de: "/obras/azul/", a: "/obras/azul-marino/" });
  assert.deepEqual(pares.find((p) => p.de === "/obras/rojo/"), { de: "/obras/rojo/", a: undefined });
});

test("emparejar: el menú y el pie (lo que sale en todas las páginas) no cuentan para decidir si se parecen", () => {
  const menu = "Inicio Obras Exposiciones Sobre mí Contacto Aviso legal Política de privacidad Cookies Instagram Facebook Todos los derechos reservados Hecho en Valencia";
  const antes = new Map([
    ["index.html", `${menu} Bienvenidos al estudio`],
    ["obras/rojo/index.html", `${menu} Rojo pasión acrílico 2023`],
  ]);
  const despues = new Map([
    ["index.html", `${menu} Bienvenidos al estudio`],
    ["noticias/feria/index.html", `${menu} Estaremos en la feria de arte de mayo`],
  ]);
  assert.deepEqual(emparejar(antes, despues), [{ de: "/obras/rojo/", a: undefined }]);
});

test("borrar una entrada a propósito no avisa de que su página ya no existe; si desaparecen más, sí (webs nuevas, 22-12)", () => {
  const pares = [{ de: "/obras/roja/", a: undefined }, { de: "/obras/azul/", a: "/obras/azul-2/" }];
  assert.deepEqual(sinLasQueBorro(pares, 1), [pares[1]]);
  assert.deepEqual(sinLasQueBorro([...pares, { de: "/contacto/", a: undefined }], 1).length, 3);
  assert.deepEqual(sinLasQueBorro(pares, 0), pares);
  // la página de una etiqueta que solo tenía esa entrada se va con ella (23-12)
  const etiqueta = { de: "/tags/dulce/", a: undefined };
  assert.deepEqual(sinLasQueBorro([...pares, etiqueta], 1, (de) => de === "/tags/dulce/"), [pares[1]]);
});

test("anadirRedirecciones: un nombre con espacios o tildes va escrito como en la barra del navegador (con espacios, la línea no vale)", () => {
  const dir = mkdtempSync(join(tmpdir(), "redir-tildes-"));
  const pares = [{ de: "/mi página/", a: "/otra cosa/" }];
  assert.deepEqual(anadirRedirecciones(dir, "_redirects", pares), ["/mi%20p%C3%A1gina/ /otra%20cosa/ 301"]);
  assert.deepEqual(anadirRedirecciones(dir, "_redirects", pares), [], "no se repite");
  anadirRedirecciones(dir, "public/", pares);
  assert.match(readFileSync(join(dir, "public/mi página/index.html"), "utf-8"), /url=\.\.\/otra%20cosa\/"/);
});

test("si se deshace un cambio de nombre, la redirección de antes se quita: con las dos, la web iría de una a otra sin parar", () => {
  const dir = mkdtempSync(join(tmpdir(), "redir-vuelta-"));
  writeFileSync(join(dir, "_redirects"), "/otra /x 301\n/vieja/ /nueva/ 301\n");
  anadirRedirecciones(dir, "_redirects", [{ de: "/nueva/", a: "/vieja/" }]);
  assert.equal(readFileSync(join(dir, "_redirects"), "utf-8"), "/otra /x 301\n/nueva/ /vieja/ 301\n");
  // en GitHub Pages: la página que llevaba a la otra no cuenta como página, y se quita al volver
  const texto = "Obra azul óleo sobre lienzo de 2024 en la sala grande";
  anadirRedirecciones(dir, "public/", [{ de: "/vieja/", a: "/nueva/" }]);
  const puesta = paginasHtml(join(dir, "public")).get("vieja/index.html")!;
  const pares = emparejar(web({ "index.html": "Inicio", "vieja/index.html": puesta, "nueva/index.html": texto }), web({ "index.html": "Inicio", "vieja/index.html": texto }));
  assert.deepEqual(pares, [{ de: "/nueva/", a: "/vieja/" }]);
  anadirRedirecciones(dir, "public/", pares);
  assert.ok(!existsSync(join(dir, "public/vieja/index.html")));
  assert.ok(existsSync(join(dir, "public/nueva/index.html")));
});
