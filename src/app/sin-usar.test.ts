// Pruebas de «fotos que nadie usa» (ronda 9, función 5).
import { test } from "node:test";
import assert from "node:assert/strict";
import { fotosSinUsar } from "./sin-usar.js";

const a = (ruta: string, bytes = 1000) => ({ ruta, bytes, sha: ruta });

test("sin usar: solo las que no nombra ningún archivo, aunque el nombre lleve espacios o tildes", () => {
  const fotos = [a("media/usada.jpg"), a("media/vieja.jpg", 5000), a("media/sala grande.jpg"), a("media/jamón.png"), a("media/plato-2.webp")];
  const textos = new Map([["index.html", '<img src="/media/usada.jpg"><img src="media/sala%20grande.jpg">'], ["datos/carta.json", '{"foto":"jam\\u00f3n.png"}'], ["js/a.js", 'const f = "plato-2" + ".webp"']]);
  assert.deepEqual(fotosSinUsar(fotos, textos).map((f) => f.ruta), ["media/vieja.jpg"]);
});

test("sin usar: no propone iconos ni lo que usa el sistema con un nombre fijo", () => {
  assert.deepEqual(fotosSinUsar([a("favicon.png"), a("public/apple-touch-icon.png"), a(".github/captura.png"), a("img/og-image.jpg"), a("README/foto.png")], new Map()).map((f) => f.ruta), ["README/foto.png"]);
});

test("sin usar: «foto.jpg» no cuenta como usada porque exista «mi-foto.jpg»", () => {
  assert.equal(fotosSinUsar([a("m/foto.jpg")], new Map([["i.html", 'src="m/mi-foto.jpg"']])).length, 1);
});

test("sin usar: si el código recorre una carpeta entera, sus fotos cuentan como usadas", () => {
  const fotos = [a("media/galeria/1.jpg"), a("img/2.jpg"), a("otra/3.jpg")];
  const textos = new Map([["build.mjs", 'readdirSync(join("media", "galeria"))'], ["src/g.astro", 'import.meta.glob("/img/*.jpg")']]);
  assert.deepEqual(fotosSinUsar(fotos, textos).map((f) => f.ruta), ["otra/3.jpg"]);
});

test("sin usar: los nombres que el código monta por trozos también cuentan (el mapa de Tierra Llana)", () => {
  const fotos = [a("img/m-molino.webp"), a("img/m-toros.jpg"), a("img/x_1.png"), a("img/_web/b.jpg"), a("img/suelta.webp"), a("fotos/9.jpg")];
  const textos = new Map([["js/mapa.js", "const src = h => h.c ? `img/m-${h.c}.webp` : 'img/cruz.png'; const g = 'x_' + n + '.png'; const h = `${f}.webp`"], ["build/build.py", 'full = f"img/_web/{f}"']]);
  assert.deepEqual(fotosSinUsar(fotos, textos).map((f) => f.ruta), ["img/m-toros.jpg", "img/suelta.webp", "fotos/9.jpg"]);
});

test("sin usar: nombrar una carpeta de pasada no salva a sus fotos si lo que se recorre es otra (la web de Víctor)", () => {
  const textos = new Map([["build.py", '# el panel sube las fotos a img/subidas\nfor f in os.listdir("img/_web"):\n  if re.match(r"\\d{1,2}", f): pass']]);
  assert.deepEqual(fotosSinUsar([a("img/subidas/dsc-1.jpeg"), a("img/_web/b.jpg")], textos).map((f) => f.ruta), ["img/subidas/dsc-1.jpeg"]);
  // si la carpeta va en una variable no se sabe cuál es: cuenta cualquiera que nombre ese archivo
  assert.deepEqual(fotosSinUsar([a("img/subidas/dsc-1.jpeg")], new Map([["b.py", 'out = "img/subidas"\nos.listdir(out)']])), []);
});
