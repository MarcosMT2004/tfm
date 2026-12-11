// Pruebas de la ampliación 3 (npm test): cambios de dos en dos y en el último elemento de las listas.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parejas, peorPermitido, rutaDelUltimo } from "./pares.js";
import { panelLoDeja } from "./mutaciones.js";
import type { Campo, CampoPanel } from "./panel.js";

const campo = (def: CampoPanel, ruta: Campo["ruta"] = [def.name], archivo = "datos/x.json"): Campo => ({ archivo, formato: "json", ruta, def, medio: { input: "img", output: "/img" }, defRuta: { entrada: 0, nombres: ruta.filter((p): p is string => typeof p === "string") } });

test("peorPermitido: lo más largo que deja el panel, con las palabras más largas que deja", () => {
  const c = campo({ name: "titulo", type: "string", options: { maxlength: 63 }, pattern: { regex: "^(?![\\s\\S]*\\S{21})[\\s\\S]*$" } as any });
  const v = peorPermitido(c)!;
  assert.equal(v.length, 63);
  assert.equal(Math.max(...v.split(" ").map((p) => p.length)), 20);
  assert.equal(panelLoDeja(c, v), true);
});

test("peorPermitido: sin máximo de letras, 400 (como el Cliente Torpe); sin código si el panel lo prohíbe", () => {
  const c = campo({ name: "texto", type: "text", pattern: { regex: "^[^<>]*$" } as any });
  const v = peorPermitido(c)!;
  assert.equal(v.length, 400);
  assert.equal(panelLoDeja(c, v), true);
  assert.equal(peorPermitido(campo({ name: "foto", type: "image" })), undefined); // solo textos
});

test("parejas: dos textos de la misma tarjeta (mismo bloque), no de bloques distintos", () => {
  const t = (name: string, ruta: Campo["ruta"]) => campo({ name, type: "string" }, ruta);
  const p = parejas([t("titulo", ["obras", 0, "titulo"]), t("ficha", ["obras", 0, "ficha"]), t("lugar", ["obras", 0, "lugar"]), t("intro", ["intro"]), t("lema", ["lema"]), campo({ name: "foto", type: "image" }, ["obras", 0, "foto"])]);
  assert.deepEqual(p.map(([a, b]) => `${a.def.name}+${b.def.name}`), ["titulo+ficha", "titulo+lugar", "ficha+lugar", "intro+lema"]);
});

test("rutaDelUltimo: el mismo campo en el último elemento de cada lista; nada si solo hay uno", () => {
  const datos = { series: [{ obras: [{ t: 1 }, { t: 2 }, { t: 3 }] }, { obras: [{ t: 4 }] }] };
  assert.deepEqual(rutaDelUltimo(["series", 0, "obras", 0, "t"], datos), ["series", 1, "obras", 0, "t"]);
  assert.deepEqual(rutaDelUltimo(["obras", 0, "t"], { obras: [{ t: 1 }] }), undefined);
});
