// El diseño de la web: recibe lo que edita el cliente (datos/inicio.json) y devuelve la página. Lo usan dos:
//   - build.mjs, para publicar la web de verdad;
//   - la herramienta «Así quedaría tu web» del TFM, para enseñar la maqueta antes de hacerla.
// Al ser el mismo, la maqueta que se enseña es la web que se entrega. Sin dependencias.

// Todo lo que viene del panel se escapa: si el cliente pega «<script>», sale como texto y no se ejecuta.
export const esc = (t = "") => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const ESTILOS = ["cartel", "calido", "fino"];

const canales = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** Cuánta luz tiene un color, como la mide la norma de accesibilidad (WCAG). */
const luz = (hex) => {
  const [r, g, b] = canales(hex).map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contraste = (a, b) => (Math.max(luz(a), luz(b)) + 0.05) / (Math.min(luz(a), luz(b)) + 0.05);

/** El color del negocio, la letra que se lee encima y el mismo color, oscurecido lo justo para escribir sobre claro. */
export function colores(color) {
  const marca = /^#[0-9a-f]{6}$/i.test(color ?? "") ? color : "#1f5c4d";
  const encima = contraste(marca, "#ffffff") >= 4.5 ? "#ffffff" : "#16150f";
  let texto = marca;
  // (se compara con el fondo claro más oscuro de los tres estilos)
  while (contraste(texto, "#efe8da") < 4.5) texto = "#" + canales(texto).map((v) => Math.floor(v * 0.9).toString(16).padStart(2, "0")).join("");
  return { marca, encima, texto };
}

/** Si todavía no hay fotos, un dibujo con el color del negocio: círculos, ondas, ladrillos… según a qué se dedica. */
const DIBUJOS = {
  platos: '<circle cx="40" cy="40" r="30"/><circle cx="40" cy="40" r="19"/>',
  ondas: '<path d="M0 13q20-20 40 0t40 0M0 40q20-20 40 0t40 0M0 67q20-20 40 0t40 0"/>',
  ladrillos: '<path d="M0 1h80M0 27h80M0 53h80M20 1v26M60 27v26M20 53v27"/>',
  toldo: '<path d="M0 0v59a20 20 0 0 0 40 0V0m0 59a20 20 0 0 0 40 0V0"/>',
  tejados: '<path d="M0 60l40-36 40 36M0 80l40-36 40 36M0 40L40 4l40 36"/>',
  cruces: '<path d="M40 18v44M18 40h44"/><path d="M0-14v28M-14 0h28M80-14v28M66 0h28M0 66v28M-14 80h28M80 66v28M66 80h28"/>',
};
const dibujo = (tipo, clase, n) =>
  `<svg class="${clase} dibujo" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><defs><pattern id="d${n}" width="80" height="80" patternUnits="userSpaceOnUse">${DIBUJOS[tipo] ?? DIBUJOS.toldo}</pattern></defs><rect width="100%" height="100%" fill="url(#d${n})"/></svg>`;

/** Solo enlaces normales: nada de «javascript:» (como en plantillas/con-panel/build.mjs). */
const seguro = (u) => (/^\s*(https?:|tel:|mailto:|sms:|[^:]*$|[/#.?])/i.test(u) ? u : "#contacto");
const soloNumero = (t) => String(t ?? "").replace(/[^\d+]/g, "");

/** Los datos del negocio como los lee Google (JSON-LD). El «<» se escapa para que un texto no pueda cerrar la etiqueta. */
const paraGoogle = (d, web) =>
  JSON.stringify({ "@context": "https://schema.org", "@type": "LocalBusiness", name: d.titulo, description: d.presentacion || d.lema, telephone: d.telefono || undefined, address: d.direccion || undefined, url: web || undefined, image: web && d.foto ? web + d.foto : undefined, sameAs: d.instagram ? [d.instagram] : undefined }).replace(/</g, "\\u003c");

/** Lo que comparten todas las páginas: la cabecera del documento y el pie. */
function hoja(datos, opciones, { titulo, descripcion, cabeza = "", letras = 6, cuerpo }) {
  const c = colores(opciones.color);
  const estilo = ESTILOS.includes(opciones.estilo) ? opciones.estilo : "cartel";
  const legales = (opciones.legales ?? []).map(([ruta, nombre]) => `<a href="/${ruta}/">${esc(nombre)}</a>`).join("");
  return `<!doctype html>
<html lang="es" data-estilo="${estilo}" style="--marca:${c.marca};--encima:${c.encima};--marca-texto:${c.texto};--letras:${letras}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(titulo)}</title>
  <meta name="description" content="${esc(descripcion)}">
  <meta name="theme-color" content="${c.marca}">${opciones.boceto ? '\n  <meta name="robots" content="noindex">' : ""}${cabeza}
  ${opciones.estilos ? `<style>${opciones.estilos}</style>` : '<link rel="stylesheet" href="/css/estilo.css">'}
</head>
<body>
  ${opciones.boceto ? `<p class="boceto">${esc(opciones.boceto)}</p>` : ""}
${cuerpo}
  <footer><span>© ${new Date().getFullYear()} ${esc(datos.titulo)}</span>${legales ? `<span class="legales">${legales}</span>` : ""}</footer>
</body>
</html>
`;
}

/** Aviso legal, privacidad o cookies: el texto que da la app, con la letra y los colores de la web. */
export const paginaLegal = (datos, titulo, contenido, opciones = {}) =>
  hoja(datos, opciones, { titulo: `${titulo} · ${datos.titulo}`, descripcion: `${titulo} de ${datos.titulo}`, cuerpo: `  <main class="legal"><p><a href="/">Volver a la portada</a></p>\n${contenido}</main>` });

/**
 * La página entera. `opciones`: { estilo, color, dibujo } (diseno.json; no salen en el panel del cliente),
 * `estilos` (el CSS dentro de la página, para la maqueta), `boceto` (la franja que avisa de que es un ejemplo), `web` (la
 * dirección publicada) y `legales` (las páginas del pie).
 */
export function pagina(datos, opciones = {}) {
  const servicios = datos.servicios ?? [], galeria = (datos.galeria ?? []).filter((f) => f?.foto);
  const conPrecios = servicios.some((s) => s.precio);
  // la palabra más larga del nombre decide el tamaño del título: «Peluquería» cabe entera también en un móvil
  const letras = Math.max(6, ...String(datos.titulo ?? "").split(/\s+/).map((p) => p.length));
  const tel = soloNumero(datos.telefono);
  const enlace = seguro(datos.enlace_contacto || (tel ? `tel:${tel}` : "#contacto"));
  const boton = datos.boton || (enlace.startsWith("tel:") ? "Llamar" : "Contactar");
  const apartado = datos.servicios_titulo || "Servicios";
  const foto = (f, alt, clase, n) => (f ? `<img class="${clase}" src="${esc(f)}" alt="${esc(alt)}">` : dibujo(opciones.dibujo, clase, n));
  const mapa = datos.direccion ? `https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(`${datos.titulo}, ${datos.direccion}`)}` : "";
  // la carta va por apartados, en el orden en que salen; los que no tienen, los primeros. «postres» y «Postres» es el mismo
  const grupos = new Map([["", { titulo: "", suyos: [] }]]);
  for (const s of servicios) {
    const titulo = String(s.apartado ?? "").trim(), clave = titulo.toLowerCase();
    if (!grupos.has(clave)) grupos.set(clave, { titulo, suyos: [] });
    grupos.get(clave).suyos.push(s);
  }
  const h = grupos.size > 1 ? "h4" : "h3";
  const lista = (suyos) => `<ul>
        ${suyos.map((s) => `<li><${h}>${esc(s.nombre)}</${h}>${s.precio ? `<b>${esc(s.precio)}</b>` : ""}${s.descripcion ? `<p>${esc(s.descripcion)}</p>` : ""}</li>`).join("\n        ")}
      </ul>`;
  const web = /^https?:\/\//.test(opciones.web ?? "") ? opciones.web.replace(/\/+$/, "") : "";
  // la foto que sale al mandar la web por WhatsApp; tiene que llevar la dirección entera
  const cabeza = opciones.boceto ? "" : `
  <meta property="og:title" content="${esc(datos.titulo)}">
  <meta property="og:description" content="${esc(datos.lema || datos.presentacion)}">${web ? `
  <meta property="og:url" content="${esc(web)}/">
  <meta property="og:image" content="${esc(web + datos.foto)}">
  <link rel="canonical" href="${esc(web)}/">` : ""}
  <script type="application/ld+json">${paraGoogle(datos, web)}</script>`;
  return hoja(datos, opciones, {
    titulo: `${datos.titulo}${datos.lema ? ` · ${datos.lema}` : ""}`,
    descripcion: datos.presentacion || datos.lema,
    cabeza,
    letras,
    cuerpo: `  <header class="portada">
    <nav class="barra" aria-label="Principal"><a class="nombre" href="#inicio">${esc(datos.titulo)}</a><span class="enlaces">${servicios.length ? `<a href="#servicios">${esc(apartado)}</a>` : ""}${galeria.length ? '<a href="#fotos">Fotos</a>' : ""}<a href="#contacto">Dónde estamos</a></span></nav>
    <div class="portada__texto" id="inicio">
      <h1>${esc(datos.titulo)}</h1>
      ${datos.lema ? `<p class="lema">${esc(datos.lema)}</p>` : ""}
      <a class="boton" href="${esc(enlace)}">${esc(boton)}</a>
    </div>
    ${foto(datos.foto, datos.foto_alt, "portada__foto", 0)}
  </header>
  <main>
    <section class="presentacion"><p>${esc(datos.presentacion)}</p></section>
    ${
      servicios.length
        ? `<section class="servicios${conPrecios ? " con-precios" : ""}" id="servicios">
      <h2>${esc(apartado)}</h2>
      <div class="grupos">${[...grupos.values()].filter((g) => g.suyos.length).map((g) => `${g.titulo ? `<h3 class="grupo">${esc(g.titulo)}</h3>` : ""}${lista(g.suyos)}`).join("\n      ")}</div>
    </section>`
        : ""
    }
    ${galeria.length ? `<section class="fotos" id="fotos"><h2 class="oculto">Fotos</h2><div class="fotos-${Math.min(5, galeria.length)}">${galeria.slice(0, 5).map((f) => `<img src="${esc(f.foto)}" alt="${esc(f.alt)}" loading="lazy">`).join("")}</div></section>` : ""}
    <section class="contacto" id="contacto">
      <div><h2>Dónde estamos</h2>${datos.contacto ? `<p>${esc(datos.contacto)}</p>` : ""}<a class="boton" href="${esc(enlace)}">${esc(boton)}</a></div>
      <dl>
        ${datos.direccion ? `<div><dt>Dirección</dt><dd>${esc(datos.direccion)}<br><a href="${mapa}">Cómo llegar</a></dd></div>` : ""}
        ${datos.horario ? `<div><dt>Horario</dt><dd>${esc(datos.horario).replace(/\n/g, "<br>")}</dd></div>` : ""}
        ${datos.telefono ? `<div><dt>Teléfono</dt><dd><a href="tel:${tel}">${esc(datos.telefono)}</a></dd></div>` : ""}
        ${/^https:\/\/(www\.)?instagram\.com\//.test(datos.instagram ?? "") ? `<div><dt>Instagram</dt><dd><a href="${esc(datos.instagram)}">@${esc(datos.instagram.replace(/^.*instagram\.com\//, "").replace(/[/?].*$/, ""))}</a></dd></div>` : ""}
      </dl>
    </section>
  </main>`,
  });
}
