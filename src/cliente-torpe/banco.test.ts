import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Banco } from "./banco.js";

test("cerrar borra las copias de trabajo (cada una es la web entera) y deja la base", async () => {
  // antes se quedaban en resultados/tmp: tras unas cuantas pasadas, 51 GB y el disco lleno
  const tmp = mkdtempSync(join(tmpdir(), "banco-"));
  const banco = new Banco({ salida: "dist" } as any, "no-hace-falta", tmp);
  const carpeta = join(tmp, "trabajo-0");
  mkdirSync(join(carpeta, "dist"), { recursive: true });
  mkdirSync(join(tmp, "base"));
  (banco as any).trabajos.push({ carpeta, server: { close() {} }, url: "", ocupado: false });
  await banco.cerrar();
  assert.equal(existsSync(carpeta), false);
  assert.equal(existsSync(join(tmp, "base")), true);
});

test("dejar como estaba: si la versión publicada no llegó a generar su carpeta, no se cae (caso real del estudio)", () => {
  // En tres webs reales (ampliación 1) la versión publicada no dejó «dist» en la copia y el Guardián
  // se caía con ENOENT en vez de juzgar el cambio.
  const tmp = mkdtempSync(join(tmpdir(), "banco-"));
  const banco = new Banco({ salida: "dist" } as any, "no-hace-falta", tmp);
  (banco as any).base = join(tmp, "base");
  (banco as any).panel = { medios: [] };
  mkdirSync(join(tmp, "base"));
  const carpeta = join(tmp, "trabajo-0");
  mkdirSync(join(carpeta, "dist"), { recursive: true });
  assert.doesNotThrow(() => (banco as any).dejarComoEstaba(carpeta));
  assert.equal(existsSync(join(carpeta, "dist")), false);
});

test("tal cual: el Guardián genera la versión publicada sin reescribir sus archivos (caso real: fechas entre comillas)", async () => {
  // Una web de Jekyll ordenaba sus artículos por una fecha escrita entre comillas. Al reescribirlos, las comillas
  // se perdían y la web dejaba de generarse: el Guardián creía que ya estaba rota antes del cambio.
  const web = mkdtempSync(join(tmpdir(), "banco-web-"));
  const nota = `---\ntitulo: "Hola"\nfecha: "2026-01-02"\n---\nTexto\n`;
  mkdirSync(join(web, "notas"));
  writeFileSync(join(web, "notas/a.md"), nota);
  writeFileSync(join(web, "index.html"), "<p>Hola</p>");
  writeFileSync(join(web, ".pages.yml"), "content:\n  - name: notas\n    type: collection\n    path: notas\n    fields:\n      - { name: titulo, type: string }\n");
  const cfg = { salida: ".", construir: "", panel: ".pages.yml", paginas: ["index.html"], limiteArchivoMB: 25 } as any;
  for (const talCual of [true, false]) {
    const banco = new Banco(cfg, web, mkdtempSync(join(tmpdir(), "banco-")));
    banco.talCual = talCual;
    await banco.preparar();
    assert.equal(readFileSync(join(banco.base, "notas/a.md"), "utf-8") === nota, talCual);
    await banco.cerrar();
  }
});

test("tal cual: solo se mira en la versión publicada lo que falla con el cambio, y un archivo roto nuevo no se esconde tras uno viejo", async () => {
  const web = mkdtempSync(join(tmpdir(), "banco-web-"));
  mkdirSync(join(web, "notas"));
  // las notas ya tenían una foto rota (vieja.jpg); con el cambio, «a» estrena otra
  for (const n of ["a", "b"]) {
    mkdirSync(join(web, "notas", n));
    writeFileSync(join(web, "notas", n, "index.html"), `<img src="vieja.jpg"><p>Nota ${n}</p>`);
  }
  writeFileSync(join(web, "datos.json"), "{}");
  writeFileSync(join(web, "index.html"), "<p>Hola</p>");
  writeFileSync(join(web, ".pages.yml"), "content: []\n");
  const cfg = { salida: ".", construir: "node -e 0", panel: ".pages.yml", paginas: ["index.html"], limiteArchivoMB: 25, maxPaginas: 20 } as any;
  const banco = new Banco(cfg, web, mkdtempSync(join(tmpdir(), "banco-")));
  banco.talCual = true;
  await banco.preparar();
  await banco.abrirTrabajos(1);
  const conFoto = await banco.probar((c) => writeFileSync(join(c, "notas/a/index.html"), `<img src="vieja.jpg"><img src="nueva.jpg"><p>Nota a</p>`));
  assert.deepEqual(conFoto.problemas.map((p) => p.detalle), ["notas/a/index.html → notas/a/nueva.jpg"]);
  // una nota nueva que repite el fallo de sus hermanas no estrena nada: solo su propia copia de la foto que falta
  const sinNada = await banco.probar((c) => writeFileSync(join(c, "notas/a/index.html"), `<img src="vieja.jpg"><p>Nota a cambiada</p>`));
  assert.deepEqual(sinNada.problemas, []);
  await banco.cerrar();
});
