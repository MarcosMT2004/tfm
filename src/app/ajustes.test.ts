// 24-12: los ajustes del Guardián con casillas, sin tocar archivos a mano.
import { test } from "node:test";
import assert from "node:assert/strict";
import { aplicarAjustes, camposDe, GRUPOS_DELICADOS, leerAjustes } from "./ajustes.js";

const FLUJO = 'env:\n  ESPERA_MINUTOS: "3"\n  AVISOS_AL_CLIENTE: "si"\n';
const INFORME = 'env:\n  INFORME_AL_CLIENTE: "no" # «si»: el informe va al cliente\n';
const config = JSON.stringify({ nombre: "Bar", construir: "", delicados: ["precio", "Tarifa", "menú del día"], frases: ["Reservar"], marca: { nombre: "Marcos", logo: "logo.svg" } });

test("leerAjustes: reconoce los grupos y deja aparte las palabras propias", () => {
  const a = leerAjustes(config, FLUJO, INFORME);
  assert.deepEqual([a.grupos, a.otras, a.frases, a.avisos, a.informe, a.marca.nombre], [["precios"], ["menú del día"], ["Reservar"], true, false, "Marcos"]);
});

test("aplicarAjustes: solo cambia los archivos que tocan, y no pierde lo demás", () => {
  const archivos = aplicarAjustes({ config, flujo: FLUJO, informe: INFORME }, { "d-precios": "si", "d-borrar": "si", otras: "menú del día, vino", frases: "Reservar\n\nMesa ", avisos: "si", informe: "si", nombre: "Marcos", color: "#112233" });
  assert.deepEqual([...archivos.keys()].sort(), [".github/workflows/informe-mes.yml", ".guardian.json"]);
  assert.deepEqual(JSON.parse(archivos.get(".guardian.json")!), { nombre: "Bar", construir: "", delicados: ["precio", "tarifa", "borrar-paginas", "menú del día", "vino"], frases: ["Reservar", "Mesa"], marca: { nombre: "Marcos", logo: "logo.svg", color: "#112233" } });
  assert.match(archivos.get(".github/workflows/informe-mes.yml")!, /INFORME_AL_CLIENTE: "si" # «si»/);
});

test("aplicarAjustes: sin cambiar nada, no hay nada que proponer; y lo vacío se quita", () => {
  const v = { "d-precios": "si", otras: "menú del día", frases: "Reservar", avisos: "si", nombre: "Marcos", color: "#00463c" };
  assert.equal(aplicarAjustes({ config, flujo: FLUJO, informe: INFORME }, v).size, 0);
  const vacio = JSON.parse(aplicarAjustes({ config, flujo: FLUJO, informe: INFORME }, { avisos: "si", nombre: "Marcos" }).get(".guardian.json")!);
  assert.deepEqual([vacio.delicados, vacio.frases], [undefined, undefined]);
});

test("camposDe: cuántos campos del panel entran en cada grupo, buscando igual que el Guardián", () => {
  const panel = "content:\n  - { name: carta, label: Carta, type: collection, path: c, fields: [{ name: plato, label: Plato, type: string }, { name: precio, label: Cuánto cuesta, type: string }] }\n  - { name: horarios, label: Horarios, type: file, path: h.json, fields: [{ name: dia, label: Día, type: string }, { name: hora, label: Hora, type: string }] }\n";
  const de = (id: string) => camposDe(panel, GRUPOS_DELICADOS.find((g) => g.id === id)!.palabras);
  assert.deepEqual([de("precios"), de("horarios"), de("contacto")], [1, 2, 0]);
});
