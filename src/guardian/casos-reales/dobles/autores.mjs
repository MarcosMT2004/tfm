// Doble de un blog en Astro con autores: cada entrada dice su autor por el nombre de su archivo
// (src/content/autores/ana-perez.json → «ana-perez»). Si el autor escrito no existe, la página del blog
// falla con el texto real de esa web («Author not found for slug»).
import { entradas, escribirWeb, fallar } from "./comun.mjs";

const autores = new Set(entradas("src/content/autores").map((a) => a.slug));
const paginas = { "index.html": "<h1>Inicio</h1>" };
const posts = entradas("src/content/blog");
for (const { slug, datos } of posts) {
  if (!autores.has(datos.author))
    fallar(`  ├─ /blog/page/1/index.htmlEntry autores → ${datos.author} was not found.\n[ERROR] [build] Caught error rendering /blog/page/1: Error: [Blog Page 1] Author not found for slug: "${datos.author}" in post "undefined".`);
  paginas[`blog/${slug}/index.html`] = `<h1>${datos.title}</h1><p>Por ${datos.author}</p>`;
}
paginas["blog/index.html"] = `<h1>Blog</h1>${posts.map((p) => `<p>${p.datos.title}</p>`).join("")}`;
escribirWeb(paginas);
