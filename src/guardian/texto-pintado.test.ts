// Pruebas de «el texto que ve la visita» en webs sin paso de generar (Tierra Llana, 12-12-2026).
// En esas webs el HTML trae un texto de reserva y el JavaScript lo cambia por lo de datos/*.json al abrirse:
// leer el HTML del disco daba el texto viejo y el Guardián avisaba de que «el cambio no aparece en la web».
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { textoPintado } from "./texto-pintado.js";

function web(titulo: string): string {
  const dir = mkdtempSync(join(tmpdir(), "pintado-"));
  mkdirSync(join(dir, "datos"));
  writeFileSync(join(dir, "datos/noticias.json"), JSON.stringify([{ titulo }]));
  writeFileSync(
    join(dir, "index.html"),
    `<!doctype html><html><body><h3 id="t">Texto de reserva del HTML</h3>
     <script>fetch("datos/noticias.json").then((r) => r.json()).then((l) => { document.getElementById("t").textContent = l[0].titulo; });</script>
     </body></html>`,
  );
  return dir;
}

test("textoPintado: devuelve lo que ve la visita después del JavaScript, no el texto de reserva del HTML", async () => {
  const dir = web("Concierto en la Casa de la Cultura");
  try {
    const texto = await textoPintado(dir, ["index.html"]);
    assert.match(texto, /Concierto en la Casa de la Cultura/);
    assert.doesNotMatch(texto, /Texto de reserva/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("textoPintado: una página que no existe no rompe nada (cuenta como vacía)", async () => {
  const dir = web("Hola");
  try {
    assert.equal((await textoPintado(dir, ["no-existe.html"])).trim(), "");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
