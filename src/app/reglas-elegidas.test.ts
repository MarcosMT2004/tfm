// Pruebas de «elegir las reglas una a una» (idea 5 de la ronda 4).
import { test } from "node:test";
import assert from "node:assert/strict";
import { aplicarElegidas, reglaPuesta } from "./reglas-elegidas.js";
import type { Regla } from "../cliente-torpe/reglas.js";

const PANEL = `content:
  - name: inicio
    type: file
    path: datos/inicio.json
    fields:
      - name: titulo
        type: string
      - name: foto
        type: image
`;
const regla = (o: Partial<Regla>): Regla => ({ campo: "inicio.titulo", defRuta: { entrada: 0, nombres: ["titulo"] }, clave: "maxlength", valor: 40, porque: "se sale", origen: "prueba", ...o }) as Regla;

test("reglaPuesta: una regla que ya está en el panel de la web cuenta como puesta; si no, no", () => {
  const conRegla = PANEL.replace("        type: string\n", "        type: string\n        options:\n          maxlength: 40\n");
  assert.equal(reglaPuesta(PANEL, regla({})), false);
  assert.equal(reglaPuesta(conRegla, regla({})), true);
  // un límite más estricto que el propuesto también vale
  assert.equal(reglaPuesta(conRegla, regla({ valor: 60 })), true);
  assert.equal(reglaPuesta(conRegla, regla({ valor: 30 })), false);
});

test("reglaPuesta: un formato (pattern) está puesto si el del panel lo incluye", () => {
  const p = regla({ clave: "pattern", valor: "^(?![\\s\\S]*\\S{32})[\\s\\S]*$", mensaje: "Sin palabras largas" });
  const conPattern = PANEL.replace("        type: string\n", "        type: string\n        pattern:\n          regex: '^(?![\\s\\S]*\\S{32})[\\s\\S]*$'\n          message: x\n");
  assert.equal(reglaPuesta(PANEL, p), false);
  assert.equal(reglaPuesta(conPattern, p), true);
});

test("aplicarElegidas: se ponen solo las elegidas, y se busca la sección por su nombre aunque el panel haya cambiado de orden", () => {
  const reordenado = `content:\n  - name: otra\n    type: file\n    path: datos/otra.json\n    fields: []\n${PANEL.replace("content:\n", "")}`;
  const t = aplicarElegidas(reordenado, [regla({}), regla({ campo: "inicio.foto", defRuta: { entrada: 0, nombres: ["foto"] }, clave: "maxsize", valor: "20MB" })], [0]);
  assert.match(t, /maxlength: 40/);
  assert.doesNotMatch(t, /maxsize/);
  assert.doesNotMatch(t.split("name: otra")[1].split("name: inicio")[0], /maxlength/);
});

test("reglasDeLaWeb y su pantalla: una web sin Cliente Torpe tiene ya reglas rápidas para decir sí o no", async () => {
  const { mkdtempSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { crearWeb } = await import("../nueva-web.js");
  const { reglasDeLaWeb, reglasWeb } = await import("./paginas/reglas.js");
  const copia = join(mkdtempSync(join(tmpdir(), "rapidas-app-")), "web");
  crearWeb("Taller Ñandú", copia, ".");
  // la plantilla ya trae sus límites; se quitan del panel para ver qué propone
  const { writeFileSync, readFileSync } = await import("node:fs");
  writeFileSync(join(copia, ".pages.yml"), readFileSync(join(copia, ".pages.yml"), "utf-8").replace(/\n\s+(required: true|options: \{ maxlength: \d+ \}|pattern: \{.*\}|list: \{ min: 1, max: 6 \})/g, (_, x) => (x.startsWith("list") ? "\n        list: true" : "")));
  const web = { id: "taller", nombre: "Taller Ñandú", tipo: "prueba" as const, copia };
  const reglas = reglasDeLaWeb(web);
  assert.ok(reglas.length >= 10, `debería proponer reglas (${reglas.length})`);
  assert.ok(reglas.every((r) => r.origen === "datos de la web"));
  assert.ok(reglas.some((r) => r.campo === "inicio.enlace_contacto" && /https/.test(String(r.valor))));
  const pagina = await reglasWeb(web);
  assert.match(pagina, /Por lo que ya tiene escrito la web/);
  assert.match(pagina, /class="tipos-regla"/);
});
