// Doble de una web con su propia revisión de datos antes de generar (como «node scripts/check-catalog.mjs»
// o un build_blog.py que comprueba las referencias). Escribe sus quejas con sus palabras, «archivo: problema»,
// y para. revision.json: { "carpeta": "content/pelucas", "obligatorios": { "photo": "missing photo" },
// "prefijo": "" } («prefijo»: lo que pone delante el lenguaje, p. ej. «ValueError: » en Python).
import { readFileSync } from "node:fs";
import { entradas, escribirWeb } from "./comun.mjs";

const { carpeta, obligatorios, prefijo = "", referencias } = JSON.parse(readFileSync("revision.json", "utf-8"));
const quejas = [];
const paginas = { "index.html": "<h1>Catálogo</h1>" };
for (const { slug, datos } of entradas(carpeta)) {
  for (const [k, queja] of Object.entries(obligatorios ?? {})) if (!datos[k]) quejas.push(`${prefijo}${slug}.json: ${queja}`);
  // referencias: cada una tiene que tener título y una dirección que empiece por http
  if (referencias && (datos[referencias] ?? []).some((r) => !r.title || !/^https?:\/\/\S+$/.test(r.url ?? "")))
    quejas.push(`${prefijo}${slug}.json: Every reference needs a title and a valid URL`);
  paginas[`${slug}/index.html`] = `<h1>${datos.name ?? datos.title ?? slug}</h1>`;
}
if (quejas.length) {
  console.error(quejas.join("\n"));
  process.exit(1);
}
escribirWeb(paginas);
