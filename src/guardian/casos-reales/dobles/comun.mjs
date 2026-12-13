// Utilidades de los «dobles» de generador: leen el contenido de la web (JSON o Markdown con cabecera
// sencilla «clave: valor») y escriben una página HTML por entrada en dist/. Sin dependencias: se copian
// a una carpeta temporal y se ejecutan con node, como haría `npm run build` en la web real.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/** Lee una entrada: JSON tal cual; en Markdown, la cabecera entre «---» (una clave por línea) y el texto. */
export function leerEntrada(ruta) {
  const t = readFileSync(ruta, "utf-8");
  if (ruta.endsWith(".json")) return JSON.parse(t);
  const m = t.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  const datos = {};
  for (const l of (m?.[1] ?? "").split("\n")) {
    const x = l.match(/^(\w+):\s*(.*)$/);
    if (x) datos[x[1]] = x[2].replace(/^"(.*)"$/, "$1");
  }
  datos.body = m?.[2] ?? t;
  return datos;
}

/** Las entradas de una carpeta: [{ slug, datos }], ordenadas por nombre. */
export function entradas(carpeta) {
  if (!existsSync(carpeta)) return [];
  return readdirSync(carpeta).filter((f) => /\.(md|json)$/.test(f)).sort().map((f) => ({ slug: f.replace(/\.\w+$/, ""), datos: leerEntrada(join(carpeta, f)) }));
}

/** Empieza de cero (como en GitHub Actions) y escribe las páginas: { "ruta/index.html": "texto" }. */
export function escribirWeb(paginas) {
  rmSync("dist", { recursive: true, force: true });
  for (const [ruta, texto] of Object.entries(paginas)) {
    mkdirSync(join("dist", ruta, ".."), { recursive: true });
    writeFileSync(join("dist", ruta), `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Web</title></head><body><main>${texto}</main></body></html>`);
  }
}

/** Para y deja el error como lo escribe el generador real (y dist/ vacía, como en una publicación fallida). */
export function fallar(texto) {
  rmSync("dist", { recursive: true, force: true });
  console.error(texto);
  process.exit(1);
}
