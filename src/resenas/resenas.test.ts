// «Cartel para pedir reseñas» (ronda 14, función 4).
import { test } from "node:test";
import assert from "node:assert/strict";
import { avisoDelEnlace, htmlDelCartel } from "./resenas.js";

const d = { negocio: "Bar <Olmo>", frase: "", enlace: "https://g.page/r/abc123/review", color: "#ffee00", tarjetas: false };

test("el enlace: vale el de Google, avisa si es de otro sitio y no deja uno que no es una dirección", () => {
  for (const e of ["https://g.page/r/abc/review", "https://search.google.com/local/writereview?placeid=x", "https://maps.app.goo.gl/x"]) assert.equal(avisoDelEnlace(e), undefined, e);
  assert.equal(avisoDelEnlace("https://www.tripadvisor.es/x")?.grave, false);
  assert.equal(avisoDelEnlace("https://google.com.malo.es/x")?.grave, false);
  for (const e of ["", "g.page/r/abc", "javascript:alert(1)", `https://g.page/${"a".repeat(220)}`]) assert.equal(avisoDelEnlace(e)?.grave, true, e);
});

test("el cartel lleva un QR; la hoja de tarjetas, ocho. Sin enlace, se ve dónde irá", () => {
  const cuantos = (h: string) => h.match(/<svg/g)?.length ?? 0;
  assert.equal(cuantos(htmlDelCartel(d)), 1);
  assert.equal(cuantos(htmlDelCartel({ ...d, tarjetas: true })), 8);
  assert.match(htmlDelCartel({ ...d, enlace: "" }), /Aquí irá el QR/);
  assert.match(htmlDelCartel(d), /Bar &lt;Olmo&gt;/);
});
