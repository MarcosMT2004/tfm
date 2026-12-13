// Doble de una web con fotos. fotos.json: { "carpeta": "src/fotos", "rehacer": true|false }.
// Con «rehacer» (como Astro o Eleventy Image) cada foto se vuelve a guardar sin sus datos internos (EXIF):
// aquí, quitando el trozo APP1 del JPG. Sin «rehacer», las fotos se publican tal cual.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { escribirWeb } from "./comun.mjs";

const { carpeta, rehacer } = JSON.parse(readFileSync("fotos.json", "utf-8"));
/** El JPG sin el trozo EXIF («FF E1 + largo + Exif»). */
function sinExif(b) {
  const trozos = [b.subarray(0, 2)];
  let i = 2;
  while (i + 4 <= b.length && b[i] === 0xff && b[i + 1] !== 0xda) {
    const fin = i + 2 + b.readUInt16BE(i + 2);
    if (!(b[i + 1] === 0xe1 && b.toString("binary", i + 4, i + 10) === "Exif\0\0")) trozos.push(b.subarray(i, fin));
    i = fin;
  }
  trozos.push(b.subarray(i));
  return Buffer.concat(trozos);
}
const fotos = readdirSync(carpeta).filter((f) => /\.jpe?g$/i.test(f)).sort();
escribirWeb({ "index.html": `<h1>Galería</h1>${fotos.map((f) => `<img src="/fotos/${f}" alt="">`).join("")}` });
mkdirSync("dist/fotos", { recursive: true });
for (const f of fotos) {
  const b = readFileSync(join(carpeta, f));
  writeFileSync(join("dist/fotos", f), rehacer ? sinExif(b) : b);
}
