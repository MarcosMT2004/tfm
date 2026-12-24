// Genera la web: lee datos/inicio.json (lo que edita el cliente en el panel) y escribe dist/.
// Sin dependencias: solo Node. Se lanza con «node build.mjs» (lo mismo hace la publicación y el Guardián).
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { pagina, paginaLegal } from "./diseno.mjs";

const datos = JSON.parse(readFileSync("datos/inicio.json", "utf-8"));
const diseno = JSON.parse(readFileSync("diseno.json", "utf-8")); // estilo, color, dibujo y dirección de la web: los pones tú, no salen en el panel

// Si falta algo imprescindible, se para con un mensaje claro (el Guardián lo traduce para el cliente).
for (const campo of ["titulo", "presentacion", "foto", "enlace_contacto"])
  if (!datos[campo]) throw new Error(`Falta «${campo}» en datos/inicio.json`);
for (const foto of [datos.foto, ...(datos.galeria ?? []).map((f) => f?.foto).filter(Boolean)])
  if (!existsSync("." + foto)) throw new Error(`La foto ${foto} no existe`);

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist", { recursive: true });
// las páginas legales que haya en legal/ (las da la app), con el diseño de la web y enlazadas en el pie
const LEGALES = [["aviso-legal", "Aviso legal"], ["privacidad", "Privacidad"], ["cookies", "Cookies"]];
diseno.legales = LEGALES.filter(([ruta]) => existsSync(`legal/${ruta}.html`));
for (const [ruta, nombre] of diseno.legales) {
  const texto = readFileSync(`legal/${ruta}.html`, "utf-8");
  const falta = texto.match(/\[(FALTA: [^\]]+)\]/);
  if (falta) throw new Error(`legal/${ruta}.html está sin terminar. ${falta[1]}`);
  mkdirSync(`dist/${ruta}`);
  writeFileSync(`dist/${ruta}/index.html`, paginaLegal(datos, nombre, texto, diseno));
}
writeFileSync("dist/index.html", pagina(datos, diseno));
// el mapa para Google, en cuanto diseno.json dice cuál es la dirección de la web
const web = (diseno.web ?? "").replace(/\/+$/, "");
if (web) {
  const rutas = ["/", ...diseno.legales.map(([ruta]) => `/${ruta}/`)];
  writeFileSync("dist/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${rutas.map((r) => `<url><loc>${web}${r}</loc></url>`).join("")}</urlset>\n`);
  writeFileSync("dist/robots.txt", `User-agent: *\nAllow: /\nSitemap: ${web}/sitemap.xml\n`);
}
for (const carpeta of ["css", "img", "fuentes"]) cpSync(carpeta, `dist/${carpeta}`, { recursive: true });
if (existsSync("public")) cpSync("public", "dist", { recursive: true }); // lo que se publica tal cual
console.log("Web generada en dist/");
