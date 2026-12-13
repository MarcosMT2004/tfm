// Ampliación 4 (fotos del cliente): el aviso de «la foto lleva la ubicación GPS» solo tiene sentido si la
// ubicación llega a la web publicada. Muchas webs rehacen las fotos al generarse y la quitan (lo midió
// fuga-gps.ts). Guardián entero sobre una web mínima, con un doble que rehace o no las fotos.
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { rmSync } from "node:fs";
import { conExif } from "../cliente-torpe/imagenes.js";
import { guardian, montar } from "./casos-reales/montar.js";

const PANEL = `media:
  input: src/fotos
  output: /fotos
content:
  - name: galeria
    label: Galería
    type: file
    path: src/galeria.json
    format: json
    fields:
      - { name: portada, label: Portada, type: image }
`;

// una foto JPG de verdad, lisa, de 80 × 60 píxeles (hecha para la prueba)
const FOTO = Buffer.from("/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAA8AFADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwC/RRRXecQUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAf//Z", "base64");

function web(rehacer: boolean) {
  const foto = FOTO;
  return {
    doble: "fotos.mjs",
    config: { "fotos.json": JSON.stringify({ carpeta: "src/fotos", rehacer }) },
    panel: PANEL,
    antes: { "src/fotos/plaza.jpg": foto, "src/galeria.json": JSON.stringify({ portada: "/fotos/plaza.jpg" }) },
    // el cliente sube una foto hecha con el móvil en casa (con la ubicación dentro) y la pone de portada
    cambio: { "src/fotos/casa.jpg": conExif(foto, { lat: 39.47, lon: -0.38 }), "src/galeria.json": JSON.stringify({ portada: "/fotos/casa.jpg" }) },
  };
}

describe("ubicación GPS de las fotos subidas", { concurrency: 2 }, () => {
  test("si la web publica las fotos tal cual, avisa de la ubicación", { timeout: 120_000 }, async () => {
    const dir = montar(web(false));
    try {
      const { resultado, salida } = await guardian(dir);
      assert.ok(resultado, salida.slice(-1500));
      assert.ok(resultado.avisos.some((a: any) => /ubicación GPS/.test(a.que)), JSON.stringify(resultado.avisos));
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("si la web rehace las fotos y la quita, no avisa (sería una falsa alarma)", { timeout: 120_000 }, async () => {
    const dir = montar(web(true));
    try {
      const { resultado, salida } = await guardian(dir);
      assert.ok(resultado, salida.slice(-1500));
      assert.ok(!resultado.avisos.some((a: any) => /ubicación GPS/.test(a.que)), JSON.stringify(resultado.avisos));
      assert.notEqual(resultado.veredicto, "frenado");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
