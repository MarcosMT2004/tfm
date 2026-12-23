import { test } from "node:test";
import assert from "node:assert/strict";
import { contarMes, type Revision } from "./mes-cuentas.js";

const rev = (r: Partial<Revision>): Revision => ({ dia: "2026-11-02T10:00", accion: "guardar", sesion: "a", que: "", tipo: "bueno", veredicto: "publicado", avisos: [], correo: false, pendientes: [], publica: [], pierde: [], segundos: 1, ...r });
const foto = { grave: true, donde: "Eventos", que: "se ha borrado la foto" };

test("mes: un cambio bueno que se queda fuera por uno malo de antes cuenta como arrastrado, no como falsa alarma", () => {
  const c = contarMes([
    rev({ sesion: "malo", tipo: "rompe", veredicto: "frenado", avisos: [foto], correo: true, pendientes: ["malo"] }),
    rev({ sesion: "b", dia: "2026-11-03T10:00", veredicto: "frenado", avisos: [foto], correo: true, pendientes: ["malo"] }),
    rev({ sesion: "malo", accion: "arreglo", dia: "2026-11-04T10:00", publica: ["malo", "b"] }),
  ]);
  assert.equal(c.rompen, 1);
  assert.equal(c.rompenFrenados, 1);
  assert.equal(c.arrastrados, 1);
  assert.equal(c.buenosConAviso, 0);
  assert.equal(c.correos, 2);
  assert.equal(c.correosRepetidos, 1);
  assert.equal(c.horasMax, 24); // «b», guardado el día 3 y publicado el 4
});

test("mes: un aviso nuevo en un cambio bueno es una falsa alarma; el que ya salía antes, no", () => {
  const raro = { grave: false, donde: "Carta", que: "es muy largo" };
  const c = contarMes([
    rev({ sesion: "a", veredicto: "publicado-con-avisos", avisos: [raro], correo: true, publica: ["a"] }),
    rev({ sesion: "malo", tipo: "rompe", veredicto: "frenado", avisos: [foto], pendientes: ["malo"] }),
    rev({ sesion: "c", veredicto: "frenado", avisos: [foto, raro], pendientes: ["malo"] }),
    rev({ sesion: "d", veredicto: "frenado", avisos: [foto, raro], pendientes: ["malo"] }),
  ]);
  assert.equal(c.buenosConAviso, 2); // «a» y «c»; en «d» no hay nada nuevo
  assert.deepEqual(c.sinPublicar, ["c", "d"]);
});

test("mes: frenar un cambio bueno sin nada malo pendiente es lo peor, y se cuenta aparte", () => {
  assert.equal(contarMes([rev({ veredicto: "frenado", avisos: [foto] })]).buenosFrenadosSinMotivo, 1);
});

test("mes: lo que «Deshacer» quita y estaba bien cuenta como perdido", () => {
  const c = contarMes([rev({ sesion: "b" }), rev({ accion: "deshacer", sesion: "", pierde: ["b"] })]);
  assert.deepEqual(c.perdidos, ["b"]);
});

test("mes: los despistes se dan por vistos si hay algún aviso nuevo", () => {
  const c = contarMes([rev({ tipo: "despiste", publica: ["a"] }), rev({ sesion: "z", tipo: "despiste", veredicto: "publicado-con-avisos", avisos: [{ grave: false, donde: "x", que: "y" }], publica: ["z"] })]);
  assert.deepEqual([c.despistes, c.despistesVistos], [2, 1]);
});
