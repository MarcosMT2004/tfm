// Pruebas del Guardián con datos que el panel no muestra (npm test): Pages CMS los borra al guardar.
import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { diferencias } from "./cambios.js";
import { datosOcultosBorrados } from "./comprobaciones.js";

function publicada(): string {
  const dir = mkdtempSync(join(tmpdir(), "guardian-ocultos-"));
  mkdirSync(join(dir, "src/pages"), { recursive: true });
  writeFileSync(join(dir, ".pages.yml"), "content:\n  - name: paginas\n    label: Páginas\n    type: collection\n    path: src/pages\n    fields:\n      - { name: title, label: Título, type: string }\n      - { name: body, type: rich-text }\n");
  writeFileSync(join(dir, "src/pages/legal.md"), "---\ntitle: Aviso legal\nkind: legal\n---\nTexto\n");
  writeFileSync(join(dir, "src/pages/otra.md"), "---\ntitle: Otra\nkind: libre\n---\nTexto\n");
  return dir;
}

test("Guardián: avisa (sin frenar) si al guardar se ha borrado un dato que el panel no muestra", () => {
  const antes = publicada();
  const despues = mkdtempSync(join(tmpdir(), "guardian-ocultos-despues-"));
  cpSync(antes, despues, { recursive: true });
  // lo que deja Pages CMS al guardar la página legal con otro título: solo los campos del panel
  writeFileSync(join(despues, "src/pages/legal.md"), "---\ntitle: Aviso legal y privacidad\n---\nTexto\n");
  const avisos = datosOcultosBorrados(antes, despues, diferencias(antes, despues, ".pages.yml"), ".pages.yml");
  assert.equal(avisos.length, 1);
  assert.equal(avisos[0].grave, false);
  assert.equal(avisos[0].donde, "Páginas «legal»");
  assert.match(avisos[0].que, /se ha borrado «kind» \(valía «legal»\)/);
});

test("Guardián: si el dato oculto sigue ahí, no dice nada", () => {
  const antes = publicada();
  const despues = mkdtempSync(join(tmpdir(), "guardian-ocultos-despues-"));
  cpSync(antes, despues, { recursive: true });
  writeFileSync(join(despues, "src/pages/legal.md"), "---\ntitle: Aviso legal y privacidad\nkind: legal\n---\nTexto\n");
  assert.deepEqual(datosOcultosBorrados(antes, despues, diferencias(antes, despues, ".pages.yml"), ".pages.yml"), []);
});
