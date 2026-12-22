// Genera la web de la demostración. Está escrita como muchas webs pequeñas: funciona con lo que hay, pero
// nadie pensó en lo que podría escribir el cliente (un nombre muy largo, un precio con letras, código pegado…).
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const euros = (precio) => `${Number(String(precio).replace(",", ".")).toFixed(2).replace(".", ",")} €`;

/** La página, con lo que hay en el panel. La app la usa también para enseñarla mientras se escribe. */
export const pagina = (d) => `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${d.titulo}</title>
<meta name="description" content="${d.lema}">
<link rel="stylesheet" href="/css/estilo.css">
</head>
<body>
<header><img src="${d.foto}" alt="Un cuenco de gazpacho en una mesa, con pan y tomates"><h1>${d.titulo}</h1><p>${d.lema}</p></header>
<main>
<p class="entrada">${d.presentacion}</p>
<h2>Hoy</h2>
<ul>${d.platos.map((p) => `<li><span>${p.nombre}</span><b>${euros(p.precio)}</b></li>`).join("")}</ul>
<a class="reservar" href="mailto:${d.correo}">Reservar</a>
<p class="correo">${d.correo}</p>
</main>
</body>
</html>
`;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  rmSync("dist", { recursive: true, force: true });
  mkdirSync("dist");
  writeFileSync("dist/index.html", pagina(JSON.parse(readFileSync("datos/inicio.json", "utf-8"))));
  for (const carpeta of ["css", "img"]) cpSync(carpeta, `dist/${carpeta}`, { recursive: true });
}
