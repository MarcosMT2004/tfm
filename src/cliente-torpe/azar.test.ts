// Pruebas de la comparación con el azar (npm test).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { azar, valorAlAzar } from "./azar.js";
import { comparar } from "./comparar.js";
import type { Resumen } from "./informe.js";

test("azar: la misma semilla da los mismos cambios", () => {
  const a = azar(7);
  const b = azar(7);
  const va = Array.from({ length: 50 }, () => valorAlAzar(a));
  const vb = Array.from({ length: 50 }, () => valorAlAzar(b));
  assert.deepEqual(va, vb);
  assert.notDeepEqual(va, Array.from({ length: 50 }, () => valorAlAzar(azar(8))));
  // en 50 valores salen varios tipos distintos
  assert.ok(new Set(va.map((v) => v[0])).size >= 5);
});

test("comparar: cuenta pares campo + rotura solo con cambios realistas", () => {
  const dir = mkdtempSync(join(tmpdir(), "comparar-"));
  const resumen = (causas: Resumen["causas"]): Resumen => ({ version: 1, web: "Prueba", copia: "x", fecha: "", campos: 3, probados: 10, realistas: 8, rompen: 4, rompenRealistas: 3, minutos: 1, causas });
  const escribir = (d: string, r: Resumen) => {
    mkdirSync(join(dir, d), { recursive: true });
    writeFileSync(join(dir, d, "resumen.json"), JSON.stringify(r));
  };
  escribir("web", resumen([
    { tipoCampo: "string", cambio: "vaciar", rotura: "no-publica", realista: true, campos: ["a", "b"], camposRealistas: ["a", "b"], ejemplo: "", detalle: "" },
    { tipoCampo: "string", cambio: "larguisimo", rotura: "se-sale", realista: false, campos: ["c"], camposRealistas: [], ejemplo: "", detalle: "" },
  ]));
  escribir("web-azar-1", resumen([{ tipoCampo: "string", cambio: "azar-vacio", rotura: "no-publica", realista: true, campos: ["a"], camposRealistas: ["a"], ejemplo: "", detalle: "" }]));
  escribir("web-azar-2", resumen([{ tipoCampo: "number", cambio: "azar-texto", rotura: "frenado", realista: true, campos: ["d"], camposRealistas: ["d"], ejemplo: "", detalle: "" }]));
  const c = comparar(join(dir, "web"))!;
  assert.equal(c.semillas, 2);
  assert.equal(c.torpe.pares, 2);
  assert.equal(c.torpe.graves, 2);
  assert.equal(c.azar.pares, 1);
  assert.deepEqual(c.soloAzar, ["d · frenado"]);
  assert.equal(c.exacto, true);
});

test("aprendido: guarda cada valor frenado una vez y lo prueba en los campos del mismo tipo", async () => {
  const { aprender, leerAprendido, mutacionesAprendidas } = await import("./aprendido.js");
  const archivo = join(mkdtempSync(join(tmpdir(), "aprendido-")), "aprendido.json");
  const r = { version: 1 as const, web: "Ajat", fecha: "2026-12-11", veredicto: "frenado" as const, cambios: [], nuevas: [], borradas: [], fotosNuevas: [], fotosBorradas: [], avisos: [], segundos: 1, casos: [{ archivo: "a.md", ruta: ["order"], tipo: "number", valor: 5.5, motivo: "tiene que ser entero" }] };
  assert.equal(aprender(r, archivo), 1);
  assert.equal(aprender(r, archivo), 0); // repetido: no se añade
  const casos = leerAprendido(archivo);
  const campo = (name: string, type: string) => ({ archivo: "x.json", formato: "json" as const, ruta: [name], def: { name, type }, medio: { input: "img", output: "/img" }, defRuta: { entrada: 0, nombres: [name] } });
  const m = mutacionesAprendidas([campo("precio", "number"), campo("titulo", "string"), campo("plazas", "number")], casos);
  assert.deepEqual(m.map((x) => x.campo), ["x.precio", "x.plazas"]);
  assert.ok(m.every((x) => x.realista && x.cambio === "aprendido-1"));
});

test("azar: solo cuenta como realista lo que el control del panel puede guardar", async () => {
  const { controlLoGuarda } = await import("./azar.js");
  const { BORRAR } = await import("./mutaciones.js");
  const campo = (type: string, formato: "json" | "yaml" = "json", list = false) => ({ archivo: "x", formato, ruta: ["a"], def: { name: "a", type, list }, medio: { input: "img", output: "/img" }, defRuta: { entrada: 0, nombres: ["a"] } });
  assert.equal(controlLoGuarda(campo("string"), "hola"), true);
  assert.equal(controlLoGuarda(campo("string"), true), false); // un cuadro de texto no guarda sí/no
  // Pages CMS 3.2.1 guarda siempre texto en un cuadro de texto, también en JSON (un número que ya estuviera
  // en los datos se respeta, pero el cliente no puede crearlo escribiendo)
  assert.equal(controlLoGuarda(campo("string", "json"), 12), false);
  assert.equal(controlLoGuarda(campo("string", "yaml"), 12), false);
  assert.equal(controlLoGuarda(campo("number"), "doce"), false);
  assert.equal(controlLoGuarda(campo("image"), "algo.jpg"), false); // las fotos se eligen, no se escriben
  assert.equal(controlLoGuarda(campo("image"), BORRAR), true);
  assert.equal(controlLoGuarda(campo("object", "json", true), []), false); // Pages CMS no escribe listas vacías: las quita
  assert.equal(controlLoGuarda(campo("object"), ""), false); // un bloque no se guarda como texto vacío
  assert.equal(controlLoGuarda(campo("select"), ""), false);
  assert.equal(controlLoGuarda(campo("string"), ""), false); // vaciar borra el campo (comprobado en el código de Pages CMS)
});

test("azar que conoce el tipo: cada campo recibe algo de su tipo y el panel lo deja guardar casi siempre", async () => {
  const { valorDelTipo } = await import("./azar.js");
  const { BORRAR } = await import("./mutaciones.js");
  const campo = (type: string, list = false, options = {}) => ({ archivo: "x", formato: "json" as const, ruta: ["a"], def: { name: "a", type, list, options }, medio: { input: "img", output: "/img" }, defRuta: { entrada: 0, nombres: ["a"] } });
  const g = azar(3);
  const salen = (c: ReturnType<typeof campo>, actual?: any) => Array.from({ length: 40 }, () => valorDelTipo(g, c, actual, ["a.jpg", "b.jpg"])[1]).filter((v) => v !== BORRAR);
  assert.ok(salen(campo("string")).every((v) => typeof v === "string"));
  assert.ok(salen(campo("number")).every((v) => typeof v === "number"));
  assert.ok(salen(campo("date")).every((v) => /^\d{4}-\d\d-\d\d$/.test(v as string)));
  assert.ok(salen(campo("select", false, { values: ["si", { value: "no" }] })).every((v) => ["si", "no"].includes(v as string)));
  assert.ok(salen(campo("image")).every((v) => /^\/img\/[ab]\.jpg$/.test(v as string)));
  assert.ok(salen(campo("object", true), [{ t: 1 }]).every((v) => Array.isArray(v) && v.length >= 1));
  assert.equal(salen(campo("object")).length, 0);
});
