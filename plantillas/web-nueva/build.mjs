// Genera la web: lee datos/inicio.json (lo que edita el cliente en el panel) y escribe dist/index.html.
// Sin dependencias: solo Node. Se lanza con «node build.mjs» (lo mismo hace la publicación y el Guardián).
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const datos = JSON.parse(readFileSync("datos/inicio.json", "utf-8"));

// Todo lo que viene del panel se escapa: si el cliente pega «<script>», sale como texto y no se ejecuta.
const esc = (t = "") => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Si falta algo imprescindible, se para con un mensaje claro (el Guardián lo traduce para el cliente).
for (const campo of ["titulo", "presentacion", "foto", "enlace_contacto"])
  if (!datos[campo]) throw new Error(`Falta «${campo}» en datos/inicio.json`);
if (datos.foto && !existsSync("." + datos.foto)) throw new Error(`La foto ${datos.foto} no existe`);

const servicios = (datos.servicios ?? []).map((s) => `<li><h3>${esc(s.nombre)}</h3><p>${esc(s.descripcion)}</p></li>`).join("\n        ");

const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(datos.titulo)}</title>
  <meta name="description" content="${esc(datos.lema)}">
  <link rel="stylesheet" href="/css/estilo.css">
</head>
<body>
  <header class="portada">
    <img src="${esc(datos.foto)}" alt="${esc(datos.foto_alt)}">
    <div class="portada__texto">
      <h1>${esc(datos.titulo)}</h1>
      <p class="lema">${esc(datos.lema)}</p>
    </div>
  </header>
  <main>
    <section><p>${esc(datos.presentacion)}</p></section>
    <section>
      <h2>Servicios</h2>
      <ul class="servicios">
        ${servicios}
      </ul>
    </section>
    <section class="contacto">
      <p>${esc(datos.contacto)}</p>
      <a class="boton" href="${esc(datos.enlace_contacto)}">Contactar</a>
    </section>
  </main>
  <footer>© ${new Date().getFullYear()} ${esc(datos.titulo)}</footer>
</body>
</html>
`;

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist", { recursive: true });
writeFileSync("dist/index.html", html);
for (const carpeta of ["css", "img"]) cpSync(carpeta, `dist/${carpeta}`, { recursive: true });
if (existsSync("public")) cpSync("public", "dist", { recursive: true }); // lo que se publica tal cual
console.log("Web generada en dist/");
