// Pruebas de la ampliación 5 (npm test): relaciones que siempre se cumplen, sin decidir «a ojo» qué está roto.
import { test } from "node:test";
import assert from "node:assert/strict";
import { contar, todasLasPosiciones, textoVisible, textosDe, violaDuplicar, violaIntercambiar } from "./metamorficas.js";

test("textoVisible: quita etiquetas, scripts y estilos, y traduce los &amp;", () => {
  assert.equal(textoVisible('<p>Il <b>muro</b> &amp; otros</p><script>var x="Il muro"</script><style>.a{}</style><img alt="Il muro">'), "Il muro & otros");
});

test("textosDe: los textos de un elemento (también dentro de bloques), de 4 letras o más", () => {
  assert.deepEqual(textosDe({ titulo: "Il muro", anio: 2024, foto: "/img/a.jpg", ficha: { tecnica: "Óleo sobre lienzo", x: "ab" } }), ["Il muro", "Óleo sobre lienzo"]);
});

test("contar: veces que sale un texto en el texto de la web", () => {
  assert.equal(contar("Il muro · Il muro · Il murolo", "Il muro"), 3);
});

const paginas = (...t: string[]) => new Map(t.map((x, i) => [`p${i}.html`, x]));

test("Duplicar un elemento: sus textos salen el doble y los de los demás no cambian", () => {
  const antes = paginas("Il muro · Danzante", "Il muro");
  assert.deepEqual(violaDuplicar(antes, paginas("Il muro · Il muro · Danzante", "Il muro · Il muro"), ["Il muro"], ["Danzante"]), []);
  // la web solo enseña uno de cada título (los repetidos se pierden): se rompe la relación
  assert.deepEqual(violaDuplicar(antes, antes, ["Il muro"], ["Danzante"]), ["«Il muro» sale 2 veces y debería salir 4 (el doble)"]);
  // al añadir una obra desaparece otra (la portada solo enseña las 2 primeras)
  assert.deepEqual(violaDuplicar(antes, paginas("Il muro · Il muro", "Il muro · Il muro"), ["Il muro"], ["Danzante"]), ["«Danzante» salía 1 vez y ahora 0 (no debería cambiar)"]);
});

test("Intercambiar dos elementos: cada texto sale las mismas veces", () => {
  const antes = paginas("Il muro · Danzante · Senda");
  assert.deepEqual(violaIntercambiar(antes, paginas("Danzante · Il muro · Senda"), ["Il muro", "Danzante", "Senda"]), []);
  assert.deepEqual(violaIntercambiar(antes, paginas("Danzante · Senda"), ["Il muro", "Danzante", "Senda"]), ["«Il muro» salía 1 vez y ahora 0 (solo ha cambiado el orden)"]);
});

test("textoVisible: traduce también las letras escritas con número (&#233; → é, &#x2019; → ’)", () => {
  assert.equal(textoVisible("<p>Caf&#233; d&#x2019;Ajat</p>"), "Café d’Ajat");
});

test("textoVisible: un número de letra imposible (&#99999999;) no rompe nada: se deja tal cual", () => {
  assert.equal(textoVisible("<p>a &#99999999; b</p>"), "a &#99999999; b");
});

test("todasLasPosiciones: una lista dentro de otra se prueba en cada elemento de fuera, no solo en el primero", () => {
  // en Víctor, «salta el primero» estaba en las series de mosaico, que no son la primera serie: se escapaba
  const datos = { series: [{ obras: [1, 2] }, { obras: [1] }, { obras: [1, 2, 3] }], bloques: [{ proyectos: [{ fotos: [1, 2] }, { fotos: [1, 2] }] }] };
  assert.deepEqual(todasLasPosiciones(datos, ["series", 0, "obras"]), [["series", 0, "obras"], ["series", 1, "obras"], ["series", 2, "obras"]]);
  assert.deepEqual(todasLasPosiciones(datos, ["bloques", 0, "proyectos", 0, "fotos"]), [["bloques", 0, "proyectos", 0, "fotos"], ["bloques", 0, "proyectos", 1, "fotos"]]);
  assert.deepEqual(todasLasPosiciones(datos, ["series"]), [["series"]]);
});
