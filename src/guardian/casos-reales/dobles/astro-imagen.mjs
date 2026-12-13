// Doble de Astro con imágenes optimizadas: el campo de foto de cada entrada se busca como archivo, relativo
// a la entrada (como hace Astro con image()). Si no está, para con el mismo texto que Astro (ImageNotFound).
// imagenes.json: { "carpeta": "src/content/blog", "campo": "image" }.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { entradas, escribirWeb, fallar } from "./comun.mjs";

const { carpeta, campo } = JSON.parse(readFileSync("imagenes.json", "utf-8"));
const paginas = { "index.html": "<h1>Blog</h1>" };
for (const { slug, datos } of entradas(carpeta)) {
  const foto = datos[campo];
  if (foto && !existsSync(join(carpeta, foto)))
    fallar(`[ERROR] [vite] ✗ Build failed in 158ms\n[ImageNotFound] Could not find requested image \`${foto}\`. Does it exist?\n  Hint:\n    This is often caused by a typo in the image path. Please make sure the file exists, and is spelled correctly.\n  Error reference:\n    https://docs.astro.build/en/reference/errors/image-not-found/`);
  paginas[`blog/${slug}/index.html`] = `<h1>${datos.title ?? slug}</h1>${foto ? `<p>Foto: ${foto}</p>` : ""}`;
}
escribirWeb(paginas);
