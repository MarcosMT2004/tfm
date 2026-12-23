// Un mes con el Guardián: la web de prueba. Es un mesón inventado, hecho con la misma plantilla que las webs nuevas
// (nueva-web.ts), más una carta, el menú de la semana y los eventos, cada uno con su página. Los límites del panel son del estilo
// de los que propone la app, para que el mes se parezca al de una web entregada.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { crearWeb } from "../nueva-web.js";

const LISO = `{ regex: "^[^<>]*$", message: "Sin signos < >" }`;
const CORTO = `{ regex: "^(?![\\\\s\\\\S]*\\\\S{21})[^<>]*$", message: "Sin palabras de más de 20 letras seguidas ni signos < >" }`;
const PRECIO = `{ regex: "^\\\\d{1,3}(,\\\\d{1,2})?$", message: "Solo el número, por ejemplo 12,50" }`;
const PANEL = `
  - name: carta
    label: Carta
    type: file
    path: datos/carta.json
    format: json
    fields:
      - { name: nota, label: Nota de la carta, type: string, options: { maxlength: 160 }, pattern: ${LISO} }
      - name: platos
        label: Platos
        type: object
        list: { min: 1, max: 30 }
        fields:
          - { name: nombre, label: Plato, type: string, required: true, options: { maxlength: 50 }, pattern: ${CORTO} }
          - { name: precio, label: Precio, type: string, required: true, pattern: ${PRECIO} }
          - { name: detalle, label: Detalle, type: string, options: { maxlength: 120 }, pattern: ${LISO} }
  - name: menu
    label: Menú de la semana
    type: file
    path: datos/menu.json
    format: json
    fields:
      - { name: semana, label: Semana, type: string, required: true, options: { maxlength: 60 }, pattern: ${LISO} }
      - { name: primeros, label: Primeros, type: string, list: { min: 1, max: 5 }, options: { maxlength: 60 }, pattern: ${LISO} }
      - { name: segundos, label: Segundos, type: string, list: { min: 1, max: 5 }, options: { maxlength: 60 }, pattern: ${LISO} }
      - { name: postre, label: Postre, type: string, options: { maxlength: 60 }, pattern: ${LISO} }
      - { name: precio, label: Precio, type: string, required: true, pattern: ${PRECIO} }
  - name: eventos
    label: Eventos
    type: collection
    path: eventos
    format: json
    filename: "{primary}.json"
    fields:
      - { name: titulo, label: Título, type: string, required: true, options: { maxlength: 60 }, pattern: ${CORTO} }
      - { name: fecha, label: Fecha, type: date, required: true }
      - { name: foto, label: Foto, type: image }
      - { name: texto, label: Texto, type: text, required: true, options: { maxlength: 900 }, pattern: ${LISO} }
`;

const GENERAR = `
// ── Carta, menú y eventos ──
import { readdirSync } from "node:fs";
import { esc } from "./diseno.mjs";
const leer = (f) => JSON.parse(readFileSync(f, "utf-8"));
const hoja = (titulo, cuerpo) => \`<!doctype html>
<html lang="es" data-estilo="calido" style="--marca:#7a2e1d;--encima:#ffffff;--marca-texto:#7a2e1d;--letras:8">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>\${esc(titulo)} · \${esc(datos.titulo)}</title>
<meta name="description" content="\${esc(titulo)} en \${esc(datos.titulo)}, en el centro del pueblo"><link rel="stylesheet" href="/css/estilo.css">
<style>main{padding:0 var(--borde) 64px;max-width:900px}.linea{display:flex;justify-content:space-between;gap:20px;padding:12px 0;border-top:1px solid var(--raya)}.linea p{margin:0}</style></head>
<body><nav class="barra" aria-label="Principal"><a href="/">\${esc(datos.titulo)}</a><span class="enlaces"><a href="/carta/">Carta</a><a href="/menu/">Menú</a><a href="/eventos/">Eventos</a></span></nav>
<main><h1>\${esc(titulo)}</h1>\${cuerpo}</main><footer>\${esc(datos.telefono)}</footer></body></html>\`;
const pagina2 = (ruta, titulo, cuerpo) => { mkdirSync("dist/" + ruta, { recursive: true }); writeFileSync("dist/" + ruta + "/index.html", hoja(titulo, cuerpo)); };
const carta = leer("datos/carta.json"), menu = leer("datos/menu.json");
pagina2("carta", "Carta", carta.platos.map((p) => \`<div class="linea"><p><strong>\${esc(p.nombre)}</strong>\${p.detalle ? "<br>" + esc(p.detalle) : ""}</p><p>\${esc(p.precio)} €</p></div>\`).join("") + (carta.nota ? \`<p>\${esc(carta.nota)}</p>\` : ""));
pagina2("menu", "Menú de la semana", \`<p>\${esc(menu.semana)}</p><h2>Primeros</h2><ul>\${menu.primeros.map((x) => \`<li>\${esc(x)}</li>\`).join("")}</ul><h2>Segundos</h2><ul>\${menu.segundos.map((x) => \`<li>\${esc(x)}</li>\`).join("")}</ul>\${menu.postre ? \`<p>Postre: \${esc(menu.postre)}</p>\` : ""}<p>\${esc(menu.precio)} €</p>\`);
const eventos = readdirSync("eventos").filter((f) => f.endsWith(".json")).map((f) => ({ id: f.replace(".json", ""), ...leer("eventos/" + f) })).sort((a, b) => a.fecha.localeCompare(b.fecha));
const dia = (f) => new Date(f + "T12:00:00Z").toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
pagina2("eventos", "Eventos", eventos.map((e) => \`<div class="linea"><p><a href="/eventos/\${e.id}/">\${esc(e.titulo)}</a></p><p>\${dia(e.fecha)}</p></div>\`).join(""));
for (const e of eventos) pagina2("eventos/" + e.id, e.titulo, \`<p>\${dia(e.fecha)}</p>\${e.foto ? \`<img src="\${esc(e.foto)}" alt="\${esc(e.titulo)}" width="1600" height="1000">\` : ""}<p>\${esc(e.texto).replace(/\\n/g, "<br>")}</p>\`);
`;

const poner = (carpeta: string, archivo: string, datos: unknown) => {
  mkdirSync(join(carpeta, archivo, ".."), { recursive: true });
  writeFileSync(join(carpeta, archivo), JSON.stringify(datos, null, 2) + "\n");
};

/** Crea la web. `foto(n)` da el JPG número n (fotos distintas de verdad, para que cambiarlas se note). */
export function crearMeson(carpeta: string, foto: (n: number) => Buffer) {
  crearWeb("Mesón La Encina", carpeta);
  const panel = join(carpeta, ".pages.yml");
  // antes de los botones, dentro de «content»
  writeFileSync(panel, readFileSync(panel, "utf-8").replace(/\n(# Botones del menú)/, () => `${PANEL}\n# Botones del menú`));
  appendFileSync(join(carpeta, "build.mjs"), GENERAR);
  const cfg = JSON.parse(readFileSync(join(carpeta, ".guardian.json"), "utf-8"));
  cfg.paginas = ["index.html", "carta/index.html", "menu/index.html", "eventos/index.html"];
  writeFileSync(join(carpeta, ".guardian.json"), JSON.stringify(cfg, null, 2) + "\n");
  for (const [i, n] of ["salon", "terraza", "patio", "asado", "antigua"].entries()) writeFileSync(join(carpeta, "img/subidas", `${n}.jpg`), foto(i));
  poner(carpeta, "datos/inicio.json", {
    titulo: "Mesón La Encina",
    lema: "Cocina de leña en el centro del pueblo",
    presentacion: "Somos una casa de comidas familiar. Guisamos con leña de encina, compramos en la plaza y hacemos el pan cada mañana.",
    foto: "/img/subidas/salon.jpg",
    foto_alt: "El salón del mesón con las mesas puestas",
    servicios: [
      { nombre: "Comidas", descripcion: "Carta y menú de martes a domingo." },
      { nombre: "Celebraciones", descripcion: "Bautizos, comuniones y comidas de empresa hasta 60 personas." },
      { nombre: "Para llevar", descripcion: "Asados y guisos por encargo, con un día de antelación." },
    ],
    galeria: [
      { foto: "/img/subidas/terraza.jpg", alt: "La terraza en verano" },
      { foto: "/img/subidas/patio.jpg", alt: "El patio con la parra" },
      { foto: "/img/subidas/asado.jpg", alt: "Un cordero recién asado" },
    ],
    direccion: "Plaza Mayor, 3",
    horario: "Martes a domingo: 13:00 a 16:30\nViernes y sábado: también de 20:30 a 23:30\nLunes cerrado",
    telefono: "600 100 200",
    contacto: "Reserva por teléfono, mejor por la mañana.",
    enlace_contacto: "tel:600100200",
  });
  const platos: [string, string, string?][] = [
    ["Croquetas de jamón", "8,50", "Ocho unidades"], ["Pisto con huevo", "9"], ["Ensalada de perdiz", "12,50"], ["Queso curado", "11", "Con membrillo casero"], ["Gachas", "8"],
    ["Cordero asado", "22", "Paletilla entera, a la leña"], ["Chuletón", "28", "Un kilo, para dos"], ["Bacalao al horno", "19,50"], ["Carrilleras", "16", "Al vino tinto"], ["Migas del pastor", "9,50"],
    ["Flan de la casa", "4,50"], ["Arroz con leche", "4,50"], ["Tarta de queso", "5,50"],
  ];
  poner(carpeta, "datos/carta.json", { nota: "Pan y aperitivo incluidos. Pregunta por los platos de fuera de carta.", platos: platos.map(([nombre, precio, detalle]) => ({ nombre, precio, ...(detalle ? { detalle } : {}) })) });
  poner(carpeta, "datos/menu.json", { semana: "Del 27 al 31 de octubre", primeros: ["Lentejas con chorizo", "Ensalada mixta", "Crema de calabaza"], segundos: ["Pollo asado", "Merluza en salsa verde", "Huevos rotos"], postre: "Natillas o fruta", precio: "13,50" });
  poner(carpeta, "eventos/noche-de-difuntos.json", { titulo: "Noche de Difuntos", fecha: "2026-10-31", foto: "/img/subidas/patio.jpg", texto: "Cena con velas en el patio, con gachas dulces y buñuelos. Hace falta reservar mesa antes del jueves." });
  poner(carpeta, "eventos/vendimia.json", { titulo: "Fiesta de la vendimia", fecha: "2026-10-04", foto: "/img/subidas/terraza.jpg", texto: "Pisamos la uva en la terraza y comemos migas para todos. Los niños tienen su propio barreño y mosto recién hecho." });
  poner(carpeta, "eventos/jornadas-de-caza.json", { titulo: "Jornadas de caza", fecha: "2026-10-18", texto: "Tres fines de semana con perdiz, ciervo y jabalí en la carta. El menú completo cuesta 32 euros con vino de la tierra." });
}
