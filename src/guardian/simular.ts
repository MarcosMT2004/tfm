// Pruebas del Guardián: simula cambios de cliente sobre las copias de webs-de-prueba/ y comprueba que
// el Guardián dice lo que tiene que decir. Escribe cada aviso en resultados/guardian/<caso>.md y una
// tabla resumen en resultados/guardian/README.md.
//
//   npx tsx src/guardian/simular.ts [--solo texto] [--sin texto]
import { spawnSync } from "node:child_process";
import { copyFileSync, cpSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { BORRAR, cambiarDatos, PEGADO_DE_WORD, SOLO_INVISIBLE } from "../cliente-torpe/mutaciones.js";
import { sinDatosPersonales } from "../estudio/comparativa-cuentas.js";
import { conExif, prepararFotosRaras } from "../cliente-torpe/imagenes.js";

interface Caso {
  id: string;
  web: string;
  copia: string;
  que: string; // lo que hace el cliente, en palabras
  espera: "publica" | "avisa" | "bloquea";
  editar: (c: string, fotos: string) => void;
}

const AJAT = { web: "webs/ajat-mairie.json", copia: "webs-de-prueba/ajat-mairie" };
const VICTOR = { web: "webs/victorcorts.json", copia: "webs-de-prueba/victorcorts-actual-d2e78eb" };
const PORTFOLIO = { web: "webs/photography-portfolio.json", copia: "webs-de-prueba/photography-portfolio-template" };
const FEDERACION = { web: "webs/federacion-kit.json", copia: "webs-de-prueba/federacion-kit" };
// web de HTML ya hecho: no se genera, la página lee datos/*.json al abrirse
const TIERRA = { web: "webs/tierra-llana.json", copia: "webs-de-prueba/tierra-llana" };
// 12-12: webs nuevas (públicas, MIT o BSD), que no se usaron para hacer el Guardián
const COSTURA = { web: "webs/donna-sewing-site.json", copia: "webs-de-prueba/donna-sewing-site" };
const VECINOS = { web: "webs/villa-springs-website.json", copia: "webs-de-prueba/villa-springs-website" };
const SOCIAL = { web: "webs/SocialTech.json", copia: "webs-de-prueba/SocialTech" };
const OLIMPIADA = { web: "webs/webpage.json", copia: "webs-de-prueba/webpage" };
const NEGOCIO = { web: "webs/astro-boilerplate.json", copia: "webs-de-prueba/astro-boilerplate" };
const BODA = { web: "webs/wedding.json", copia: "webs-de-prueba/wedding" };
// 13-12: web en alemán e inglés (cada idioma, un archivo del panel con los mismos campos): caso de idiomas
const CONGRESO = { web: "webs/trk26.json", copia: "webs-de-prueba/trk26" };
const FLAMEL = { web: "webs/flamels-recipe.json", copia: "webs-de-prueba/flamels-recipe" };
const ENVIRONS = "src/content/pages/decouvrir/environs.md";
const NOTICIA = "src/content/actualites/ouverture-du-nouveau-site.md";

const CASOS: Caso[] = [
  { id: "congreso-hora-solo-aleman", ...CONGRESO, que: "cambia la hora de una ponencia en alemán y no en inglés", espera: "avisa", editar: (c) => cambiarDatos(c, "src/_data/site.json", "json", ["congress", "speakers", 1, "session"], () => "11:00") },
  {
    id: "congreso-hora-los-dos", ...CONGRESO, que: "cambia la hora de una ponencia en alemán y en inglés", espera: "publica",
    editar: (c) => {
      cambiarDatos(c, "src/_data/site.json", "json", ["congress", "speakers", 1, "session"], () => "11:00");
      cambiarDatos(c, "src/en/en.json", "json", ["site", "congress", "speakers", 1, "session"], () => "11:00");
    },
  },
  { id: "ajat-titulo", ...AJAT, que: "cambia el título de «Les environs»", espera: "publica", editar: (c) => cambiarDatos(c, ENVIRONS, "yaml-frontmatter", ["title"], () => "Les environs d'Ajat et du causse") },
  { id: "ajat-foto-borrada", ...AJAT, que: "borra de la biblioteca una foto que se usa de portada", espera: "bloquea", editar: (c) => rmSync(join(c, "src/assets/images/causse-thenon.jpg")) },
  { id: "ajat-decimal", ...AJAT, que: "pone 5,5 en el orden de una gestión", espera: "bloquea", editar: (c) => cambiarDatos(c, "src/content/demarches/acte-naissance.md", "yaml-frontmatter", ["order"], () => 5.5) },
  {
    id: "ajat-no-es-foto", ...AJAT, que: "sube un archivo que no es una foto como portada", espera: "bloquea",
    editar: (c, f) => {
      copyFileSync(join(f, "no-es-imagen.jpg"), join(c, "src/assets/images/nouvelle.jpg"));
      cambiarDatos(c, ENVIRONS, "yaml-frontmatter", ["cover", "image"], () => "nouvelle.jpg");
    },
  },
  {
    // lo que deja Pages CMS al guardar la página legal con otro título: solo los campos del panel, sin «kind»
    id: "ajat-legal-pierde-kind", ...AJAT, que: "cambia el título del aviso legal (Pages CMS borra el dato oculto «kind»)", espera: "avisa",
    editar: (c) => {
      const legal = "src/content/pages/mentions-legales.md";
      cambiarDatos(c, legal, "yaml-frontmatter", ["title"], (t) => `${t} (actualizado)`);
      for (const k of ["kind", "draft"]) cambiarDatos(c, legal, "yaml-frontmatter", [k], () => BORRAR);
    },
  },
  { id: "victor-correo-codigo", ...VICTOR, que: "pega en el correo un texto con código", espera: "bloquea", editar: (c) => cambiarDatos(c, "datos/inicio.json", "json", ["email"], () => `hola@x.com<img src=x onerror="alert(1)">`) },
  { id: "victor-palabra-larga", ...VICTOR, que: "pone una palabra muy larga en un título en cursiva", espera: "avisa", editar: (c) => cambiarDatos(c, "datos/inicio.json", "json", ["titulo_presentacion_cursiva"], () => "Superextraordinariamentebonito") },
  { id: "victor-telefono", ...VICTOR, que: "cambia el teléfono", espera: "publica", editar: (c) => cambiarDatos(c, "datos/inicio.json", "json", ["telefono"], () => "600 123 456") },
  {
    id: "portfolio-cortada", ...PORTFOLIO, que: "sube una portada que se cortó al subirla", espera: "bloquea",
    editar: (c, f) => {
      copyFileSync(join(f, "cortada.png"), join(c, "assets/images/nueva.png"));
      cambiarDatos(c, "content/projects/coast-and-night.json", "json", ["cover"], () => "/assets/images/nueva.png");
    },
  },
  {
    // ronda 3, idea 5: la web no se rompe, pero la foto vertical del móvil se ve recortada en un hueco apaisado
    id: "portfolio-foto-vertical", ...PORTFOLIO, que: "sube como portada una foto vertical hecha con el móvil", espera: "avisa",
    editar: (c, f) => {
      copyFileSync(join(f, "vertical.png"), join(c, "assets/images/vertical.png"));
      cambiarDatos(c, "content/projects/coast-and-night.json", "json", ["cover"], () => "/assets/images/vertical.png");
    },
  },
  {
    id: "ajat-foto-vertical", ...AJAT, que: "sube como portada una foto vertical hecha con el móvil", espera: "avisa",
    editar: (c, f) => {
      copyFileSync(join(f, "vertical.png"), join(c, "src/assets/images/vertical.png"));
      cambiarDatos(c, ENVIRONS, "yaml-frontmatter", ["cover", "image"], () => "vertical.png");
    },
  },
  { id: "portfolio-orden-repetido", ...PORTFOLIO, que: "pone a un proyecto el mismo orden que tiene otro", espera: "bloquea", editar: (c) => cambiarDatos(c, "content/projects/mountains-and-valleys.json", "json", ["order"], () => JSON.parse(readFileSync(join(c, "content/projects/coast-and-night.json"), "utf-8")).order) },
  { id: "portfolio-slug-cambiado", ...PORTFOLIO, que: "cambia la dirección (slug) de un proyecto ya creado", espera: "bloquea", editar: (c) => cambiarDatos(c, "content/projects/coast-and-night.json", "json", ["slug"], () => "costa-de-noche") },
  {
    // ampliación 4: una foto del móvil con la ubicación (una plaza pública) y guardada de lado
    id: "portfolio-foto-gps", ...PORTFOLIO, que: "sube una portada sacada con el móvil, con la ubicación GPS y de lado", espera: "avisa",
    editar: (c) => {
      writeFileSync(join(c, "assets/images/desde-el-movil.jpg"), conExif(readFileSync(join(c, "assets/images/hero-valley.jpg")), { giro: 6, lat: 45.17, lon: 1.13 }));
      cambiarDatos(c, "content/projects/coast-and-night.json", "json", ["cover"], () => "/assets/images/desde-el-movil.jpg");
    },
  },
  {
    id: "ajat-foto-heic", ...AJAT, que: "sube como portada una foto de iPhone en HEIC", espera: "bloquea",
    editar: (c) => {
      copyFileSync(resolve("src/guardian/fotos-de-prueba/iphone.heic"), join(c, "src/assets/images/IMG_0001.heic"));
      cambiarDatos(c, ENVIRONS, "yaml-frontmatter", ["cover", "image"], () => "IMG_0001.heic");
    },
  },
  // idea 3: cambiar el nombre de una entrada cambia su dirección (los enlaces compartidos darían error)
  { id: "ajat-renombra-pagina", ...AJAT, que: "cambia el nombre de la página «Les environs» a «alentours»", espera: "avisa", editar: (c) => renameSync(join(c, ENVIRONS), join(c, ENVIRONS.replace("environs", "alentours"))) },
  // idea 6: datos personales de otra persona en una noticia
  { id: "federacion-noticia-dni", ...FEDERACION, que: "escribe en una noticia el DNI y el móvil de la ganadora de un sorteo", espera: "avisa", editar: (c) => cambiarDatos(c, "src/content/noticias/feria-de-productos-amazonicos.md", "yaml-frontmatter", ["body"], (t) => `${t}\n\nGanadora del sorteo: Ana Pérez, DNI 12345678Z, móvil 612 345 678.\n`) },
  { id: "federacion-borra-asociacion", ...FEDERACION, que: "borra una asociación que todavía tiene productos", espera: "bloquea", editar: (c) => rmSync(join(c, "src/content/organizaciones/castanal-del-norte.md")) },
  // tercera ronda, idea 1: «¿se ve el cambio?» (se publica sin error, pero no sale en la web)
  { id: "ajat-noticia-futura", ...AJAT, que: "pone a una noticia ya publicada una fecha del mes que viene", espera: "avisa", editar: (c) => cambiarDatos(c, NOTICIA, "yaml-frontmatter", ["publishDate"], () => "2027-01-15") },
  { id: "ajat-noticia-borrador", ...AJAT, que: "marca como borrador una noticia publicada y le cambia el título", espera: "avisa", editar: (c) => { cambiarDatos(c, NOTICIA, "yaml-frontmatter", ["draft"], () => true); cambiarDatos(c, NOTICIA, "yaml-frontmatter", ["title"], () => "Le nouveau site de la mairie est ouvert") } },
  { id: "ajat-noticia-nueva-sin-desmarcar", ...AJAT, que: "crea una noticia y no quita la casilla «borrador», que viene marcada", espera: "avisa", editar: (c) => writeFileSync(join(c, "src/content/actualites/fete-du-village.md"), "---\ntitle: Fête du village le 20 juin\nsummary: Repas, musique et jeux pour les enfants sur la place de la mairie.\ndraft: true\npublishDate: 2026-12-01\n---\nVenez nombreux.\n") },
  { id: "ajat-noticia-titulo", ...AJAT, que: "cambia el título de una noticia publicada (control: sí se ve)", espera: "publica", editar: (c) => cambiarDatos(c, NOTICIA, "yaml-frontmatter", ["title"], () => "Le nouveau site de la mairie est ouvert") },
  // tercera ronda, idea 2: terceros que entran con lo que pega el cliente (cookies sin permiso)
  { id: "federacion-noticia-youtube", ...FEDERACION, que: "pega en una noticia el vídeo de YouTube tal como lo da el botón «Insertar»", espera: "avisa", editar: (c) => cambiarDatos(c, "src/content/noticias/feria-de-productos-amazonicos.md", "yaml-frontmatter", ["body"], (t) => `${t}\n\n<iframe width="560" height="315" src="https://www.youtube.com/embed/dQw4w9WgXcQ" title="YouTube video player" frameborder="0" allowfullscreen></iframe>\n`) },
  { id: "federacion-noticia-youtube-nocookie", ...FEDERACION, que: "pega el mismo vídeo en la forma sin cookies (control)", espera: "publica", editar: (c) => cambiarDatos(c, "src/content/noticias/feria-de-productos-amazonicos.md", "yaml-frontmatter", ["body"], (t) => `${t}\n\n<iframe width="560" height="315" src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ" title="Vídeo" frameborder="0" allowfullscreen></iframe>\n`) },
  // tercera ronda, idea 3: caracteres invisibles pegados de Word o WhatsApp
  { id: "victor-titulo-pegado-de-word", ...VICTOR, que: "pega desde Word el título de la presentación (espacios que no dejan partir la línea)", espera: "avisa", editar: (c) => cambiarDatos(c, "datos/inicio.json", "json", ["titulo_presentacion"], () => PEGADO_DE_WORD) },
  { id: "victor-titulo-invisible", ...VICTOR, que: "deja el título de la presentación con solo caracteres invisibles", espera: "avisa", editar: (c) => cambiarDatos(c, "datos/inicio.json", "json", ["titulo_presentacion"], () => SOLO_INVISIBLE) },
  // tercera ronda, idea 6: borrado sin querer (selecciona todo el texto de la noticia y escribe encima)
  { id: "federacion-noticia-borrada-sin-querer", ...FEDERACION, que: "selecciona todo el texto de una noticia y escribe encima una frase", espera: "avisa", editar: (c) => cambiarDatos(c, "src/content/noticias/feria-de-productos-amazonicos.md", "yaml-frontmatter", ["body"], () => "Nos vemos en la feria.\n") },
  { id: "federacion-nuevo-producto", ...FEDERACION, que: "añade un producto nuevo bien rellenado", espera: "publica", editar: (c) => writeFileSync(join(c, "src/content/productos/miel-de-monte.md"), "---\nnombre: Miel de monte\ncategoria: otros\norganizacion: rio-claro\npresentaciones:\n  - Tarro de 500 g\ndisponibilidad: disponible\ntemporada: Todo el año\nfoto: /media/prod-aceite-de-castana.svg\n---\nMiel cruda de flores del monte.\n") },
  // web sin generar (Tierra Llana)
  { id: "tierra-precio", ...TIERRA, que: "cambia el precio de la camiseta en mano", espera: "publica", editar: (c) => cambiarDatos(c, "datos/camisetas.json", "json", ["en_mano"], () => "18 €") },
  { id: "tierra-correo-largo", ...TIERRA, que: "pone un correo largo en el precio con envío", espera: "avisa", editar: (c) => cambiarDatos(c, "datos/camisetas.json", "json", ["con_envio"], () => "informacion.asociacion.productores@federaciondeasociaciones.org") },
  {
    id: "tierra-foto-pesada", ...TIERRA, que: "sube a una novedad una foto de 27 MB (el original de la cámara)", espera: "bloquea",
    editar: (c, f) => {
      mkdirSync(join(c, "img/subidas"), { recursive: true });
      copyFileSync(join(f, "pesada.png"), join(c, "img/subidas/original.png"));
      cambiarDatos(c, "datos/noticias.json", "json", [0, "foto"], () => "img/subidas/original.png");
    },
  },
  { id: "tierra-foto-que-no-esta", ...TIERRA, que: "pone en una novedad una foto que no está en la web", espera: "bloquea", editar: (c) => cambiarDatos(c, "datos/noticias.json", "json", [0, "foto"], () => "img/subidas/no-esta.jpg") },
  // 12-12: webs nuevas
  { id: "costura-titulo", ...COSTURA, que: "cambia el título de la página «Sobre mí»", espera: "publica", editar: (c) => cambiarDatos(c, "src/content/pages/about.md", "yaml-frontmatter", ["title"], () => "Hola, soy Donna") },
  {
    id: "costura-foto-vertical", ...COSTURA, que: "sube una foto vertical del móvil como portada de un proyecto (control: Astro la acepta)", espera: "publica",
    editar: (c, f) => {
      copyFileSync(join(f, "vertical.png"), join(c, "src/assets/images/movil.png"));
      cambiarDatos(c, "src/content/projects/sample-project.md", "yaml-frontmatter", ["cover"], () => "../../assets/images/movil.png");
    },
  },
  { id: "costura-foto-borrada", ...COSTURA, que: "borra de la biblioteca la foto de portada de un proyecto", espera: "bloquea", editar: (c) => rmSync(join(c, "src/assets/images/sample-project.svg")) },
  { id: "vecinos-titulo", ...VECINOS, que: "cambia el título de una noticia", espera: "publica", editar: (c) => cambiarDatos(c, "src/content/posts/upcoming-schedule.md", "yaml-frontmatter", ["title"], () => "Upcoming Events 2026-2027") },
  { id: "vecinos-correo-largo", ...VECINOS, que: "pega un correo largo en la descripción de una noticia", espera: "avisa", editar: (c) => cambiarDatos(c, "src/content/posts/upcoming-schedule.md", "yaml-frontmatter", ["description"], () => "informacion.asociacion.vecinos@villaspringsownersassociation.org") },
  { id: "social-titulo", ...SOCIAL, que: "cambia el título de una sección", espera: "publica", editar: (c) => cambiarDatos(c, "src/content/secoes/sobre-o-projeto.md", "yaml-frontmatter", ["titulo"], () => "Sobre o nosso projeto") },
  { id: "social-solo-espacios", ...SOCIAL, que: "deja el título de una sección con solo espacios (el panel lo deja guardar)", espera: "bloquea", editar: (c) => cambiarDatos(c, "src/content/secoes/sobre-o-projeto.md", "yaml-frontmatter", ["titulo"], () => "   ") },
  { id: "flamel-titulo", ...FLAMEL, que: "cambia el título de la portada", espera: "publica", editar: (c) => cambiarDatos(c, "src/index.njk", "yaml-frontmatter", ["title"], () => "La receta de Flamel") },
  { id: "olimpiada-titulo", ...OLIMPIADA, que: "cambia el título de una entrada del blog", espera: "publica", editar: (c) => cambiarDatos(c, "src/content/blog/first-post.md", "yaml-frontmatter", ["title"], () => "¡Bienvenidas y bienvenidos!") },
  {
    id: "olimpiada-no-es-foto", ...OLIMPIADA, que: "sube como foto de una entrada un archivo que no es una foto", espera: "bloquea",
    editar: (c, f) => {
      copyFileSync(join(f, "no-es-imagen.jpg"), join(c, "src/assets/portada.jpg"));
      cambiarDatos(c, "src/content/blog/first-post.md", "yaml-frontmatter", ["heroImage"], () => "../../assets/portada.jpg");
    },
  },
  {
    id: "olimpiada-foto-vertical", ...OLIMPIADA, que: "sube una foto vertical del móvil como foto de una entrada (se recorta en la lista)", espera: "avisa",
    editar: (c, f) => {
      copyFileSync(join(f, "vertical.png"), join(c, "src/assets/movil.png"));
      cambiarDatos(c, "src/content/blog/first-post.md", "yaml-frontmatter", ["heroImage"], () => "../../assets/movil.png");
    },
  },
  { id: "negocio-descripcion", ...NEGOCIO, que: "cambia la descripción del estudio", espera: "publica", editar: (c) => cambiarDatos(c, "business.json", "json", ["description"], () => "Estudio de arquitectura en Guatemala desde 2002.") },
  // el propio panel dice que el «https://» es opcional, pero la web hace new URL() con él
  { id: "negocio-web-sin-https", ...NEGOCIO, que: "escribe la dirección de la web sin «https://» (el panel lo admite)", espera: "bloquea", editar: (c) => cambiarDatos(c, "business.json", "json", ["site"], () => "www.elevenestudio.com") },
  // al vaciar el teléfono, Pages CMS quita la clave al guardar
  { id: "negocio-sin-telefono", ...NEGOCIO, que: "borra el teléfono de contacto", espera: "bloquea", editar: (c) => cambiarDatos(c, "business.json", "json", ["contact"], (v: any) => ({ ...v, tel: undefined })) },
  { id: "boda-saludo", ...BODA, que: "cambia el saludo de la portada", espera: "publica", editar: (c) => cambiarDatos(c, "_data/wedding.yml", "yaml", ["hero", "greeting"], () => "¡Nos casamos! Y queremos celebrarlo contigo.") },
  {
    // GitHub Pages admite archivos de hasta 100 MB: se publica, pero se avisa de que hará la web lenta
    id: "boda-foto-pesada", ...BODA, que: "pone de fondo de la portada la foto original de la cámara (26 MB)", espera: "avisa",
    editar: (c, f) => {
      copyFileSync(join(f, "pesada.png"), join(c, "assets/img/fondo.png"));
      cambiarDatos(c, "_data/wedding.yml", "yaml", ["hero", "background_image"], () => "/assets/img/fondo.png");
    },
  },
];

async function main() {
  const solo = process.argv.includes("--solo") ? process.argv[process.argv.indexOf("--solo") + 1] : undefined;
  const fotos = await prepararFotosRaras(resolve("resultados/tmp/fotos-raras"));
  mkdirSync("resultados/guardian", { recursive: true });
  const filas: string[] = [];
  // --sin texto: deja fuera esos casos (por ejemplo, si falta la copia de una web)
  const sin = process.argv.includes("--sin") ? process.argv[process.argv.indexOf("--sin") + 1] : undefined;
  for (const caso of CASOS.filter((x) => (!solo || x.id.includes(solo)) && (!sin || !x.id.includes(sin)))) {
    const despues = resolve("resultados/tmp/guardian-sim", caso.id);
    rmSync(despues, { recursive: true, force: true });
    cpSync(caso.copia, despues, { recursive: true, verbatimSymlinks: true, filter: (s) => !s.includes("node_modules") });
    caso.editar(despues, fotos);
    const informe = `resultados/guardian/${caso.id}.md`;
    const t = Date.now();
    const r = spawnSync(process.execPath, [resolve("node_modules/tsx/dist/cli.mjs"), "src/guardian/main.ts", "--web", caso.web, "--antes", caso.copia, "--despues", despues, "--informe", informe], { encoding: "utf-8", maxBuffer: 50 * 1024 * 1024 });
    const s = ((Date.now() - t) / 1000).toFixed(0);
    let titulo = "(sin informe)";
    try {
      writeFileSync(informe, sinDatosPersonales(readFileSync(informe, "utf-8")));
      titulo = readFileSync(informe, "utf-8").split("\n")[0].replace(/^# /, "");
    } catch {
      console.log(r.stdout, r.stderr);
    }
    const dijo = r.status === 1 ? "bloquea" : titulo.startsWith("⚠️") ? "avisa" : r.status === 0 ? "publica" : `error ${r.status}`;
    const bien = dijo === caso.espera ? "✅" : "❌";
    console.log(`${bien} ${caso.id}: espera ${caso.espera}, dice ${dijo} (${s} s)`);
    filas.push(`| [${caso.id}](${caso.id}.md) | ${caso.que} | ${caso.espera} | ${dijo} | ${bien} | ${s} s |`);
    rmSync(despues, { recursive: true, force: true });
  }
  const cab = ["# Pruebas del Guardián", "", `Fecha: ${new Date().toISOString().slice(0, 16).replace("T", " ")} (UTC)`, "", "| Caso | Qué hace el cliente | Debería | Dice | ¿Bien? | Tiempo |", "|---|---|---|---|---|---|"];
  if (!solo && !sin) writeFileSync("resultados/guardian/README.md", [...cab, ...filas, ""].join("\n"));
}

main();
