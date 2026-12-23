// «Herramientas» (rondas 8 y 9): lo que le ahorra a Marcos trabajo a mano, aparte de vigilar. Aquí está la portada;
// cada herramienta tiene su pantalla en un archivo de esta carpeta y lo que hace, en otro de src/app.
import { qrSvg } from "../../carta/qr.js";
import { versionesDe } from "../github.js";
import { crudo, html, type Html, pagina } from "../vista.js";
import { textosDe } from "./buscar.js";
import { webs } from "./comun.js";

/** En qué momento se usa cada una, que es como se buscan. */
const FASES = { conseguir: "Conseguir un cliente", hacer: "Hacerle la web y entregarla", llevar: "Cada día, con las webs que ya llevas" } as const;

// Cada dibujo enseña lo que hace la herramienta (decorativos: el texto de la tarjeta ya lo dice)
/** `palabras`: otras maneras de llamarla, para el buscador de la portada. */
const HERRAMIENTAS: { ruta: string; fase: keyof typeof FASES; nombre: string; que: string; palabras: string; dibujo: Html }[] = [
  {
    ruta: "revision",
    fase: "llevar",
    palabras: "seguridad enlaces rotos ssl candado dominio lunes",
    nombre: "Revisión semanal",
    que: "Seguridad, enlaces, Google y faltas en tus webs publicadas. Te dice solo lo que es nuevo.",
    dibujo: html`<div class="dib-revision"><p><mark>Nuevo</mark><span></span></p><p class="si"><i></i><s></s></p><p class="si"><i></i><s></s></p></div>`,
  },
  {
    ruta: "aviso",
    fase: "llevar",
    palabras: "vacaciones cerrado festivo cartel banner",
    nombre: "Aviso con fechas",
    que: "«Cerrado del 1 al 15 de agosto». El cliente lo escribe en su panel; sale y se quita solo.",
    dibujo: html`<div class="dib-web"><i></i><i></i><i></i><span>Cerrado del 1 al 15 de agosto</span></div>`,
  },
  {
    ruta: "tiempo",
    fase: "llevar",
    palabras: "recuperar deshacer copia borrado antes historial",
    nombre: "Máquina del tiempo",
    que: "Elige un día y mira qué decía la web. Recupera un texto o algo borrado sin perder lo nuevo.",
    dibujo: html`<div class="dib-tiempo">${Array.from({ length: 21 }, (_, i) => html`<i${crudo([3, 8, 9, 17].includes(i) ? ' class="hay"' : i === 12 ? ' class="este"' : "")}></i>`)}</div>`,
  },
  {
    ruta: "excel",
    fase: "llevar",
    palabras: "precios carta catálogo csv hoja actualizar tarifa menú",
    nombre: "Cargar un Excel",
    que: "Los precios o la carta que te manda el cliente. Ves qué cambia, qué es nuevo, y entra de golpe.",
    dibujo: html`<div class="dib-tabla"><b>Plato</b><b>Precio</b><span>Gazpacho</span><span>6,50</span><span>Pisto</span><span>8,00</span><span class="mal">Ajo blanco</span><span class="mal">seis</span></div>`,
  },
  {
    ruta: "buscar",
    fase: "llevar",
    palabras: "reemplazar sustituir texto teléfono",
    nombre: "Buscar y cambiar",
    que: "Un teléfono, un año o una marca en los textos de todas tus webs a la vez.",
    dibujo: html`<div class="dib-buscar"><p>Abierto desde <mark>2025</mark> en Madridejos</p><p>Tarifas de <mark>2025</mark></p><p>Temporada <mark>2025</mark> completa</p></div>`,
  },
  {
    ruta: "carta",
    fase: "llevar",
    palabras: "imprimir menú pdf precios catálogo",
    nombre: "Carta e impresos con QR",
    que: "La carta o el catálogo en PDF, con lo que hay en el panel. El QR lleva a la web.",
    dibujo: html`<div class="dib-carta"><b>Carta</b><p><span>Gazpacho</span><i></i><span>6,50</span></p><p><span>Pisto</span><i></i><span>8,00</span></p><p><span>Flan</span><i></i><span>3,50</span></p>${crudo(qrSvg("https://a.es"))}</div>`,
  },
  {
    ruta: "examen",
    fase: "conseguir",
    palabras: "analizar nota competencia comparar seo auditoría antes después resultado",
    nombre: "Examinar una web",
    que: "La de cualquiera, solo con su dirección. Nota, fallos, comparación con otras y, si interesa, el presupuesto. Todo en PDF.",
    dibujo: html`<div class="dib-nota"><b>64</b><div><i style="--v:90%"></i><i style="--v:45%"></i><i style="--v:72%"></i><i style="--v:30%"></i></div></div>`,
  },
  {
    ruta: "maqueta",
    fase: "conseguir",
    palabras: "diseño prueba ejemplo propuesta boceto",
    nombre: "Así quedaría tu web",
    que: "El nombre de un negocio, unas fotos y ya tienes su portada para enseñársela. Si dice que sí, esa misma es su web.",
    dibujo: html`<div class="dib-maqueta"><div><b>Casa Remedios</b><i></i></div><div><b>Casa<br>Remedios</b><i></i></div></div>`,
  },
  {
    ruta: "clientes",
    fase: "conseguir",
    palabras: "dinero pagos facturas cuota deben agenda seguimiento",
    nombre: "Clientes y cobros",
    que: "En qué punto está cada uno, qué toca hacer hoy y qué te deben. Te avisa en Pendiente.",
    dibujo: html`<div class="dib-clientes"><p><span>Bar Olmo</span><i style="--v:80%"></i></p><p><span>Taller Ruiz</span><i style="--v:45%"></i></p><p><span>Casa Lola</span><i style="--v:20%"></i></p></div>`,
  },
  {
    ruta: "nueva",
    fase: "conseguir",
    palabras: "precio cuánto cobrar contrato oferta tarifas",
    nombre: "Presupuesto y encargo",
    que: "Tipo de web, extras y tus precios. Sale el presupuesto y, cuando acepta, la hoja de encargo para firmar.",
    dibujo: html`<div class="dib-carta dib-cuenta"><b>Web nueva</b><p><span>Restaurante</span><i></i><span>···</span></p><p><span>Logo</span><i></i><span>···</span></p><p><strong>Total</strong><i></i><strong>··· €</strong></p></div>`,
  },
  {
    ruta: "material",
    fase: "hacer",
    palabras: "fotos textos pedir recordatorio logo",
    nombre: "Lo que falta del cliente",
    que: "Fotos, textos, precios… Marcas lo que llega y el recordatorio se escribe solo.",
    dibujo: html`<div class="dib-lista"><span class="si"><i></i>El logo</span><span class="si"><i></i>La carta con precios</span><span><i></i>Las fotos</span></div>`,
  },
  {
    ruta: "panel",
    fase: "hacer",
    palabras: "pages cms editar",
    nombre: "Ponerle panel a una web",
    que: "Una web hecha en HTML pasa a tener panel: textos, fotos y tarjetas que el cliente cambia solo. Se ve igual.",
    dibujo: html`<div class="dib-panel"><div><i></i><i></i><i></i></div><b></b><div><span>Título</span><span>Foto</span><span>Precio</span></div></div>`,
  },
  {
    ruta: "mudanza",
    fase: "hacer",
    palabras: "migrar redirecciones cambiar dominio wordpress",
    nombre: "Mudanza de web",
    que: "Cambias la web vieja por una nueva: qué direcciones se perderían y a dónde llevar cada una.",
    dibujo: html`<div class="dib-mudanza"><span>/contact</span><b>→</b><span class="si">/contacto</span><span>/la-carta-2019</span><b>→</b><span class="si">/carta</span><span>/about-us</span><b>→</b><span class="si">/el-bar</span></div>`,
  },
  {
    ruta: "legal",
    fase: "hacer",
    palabras: "cookies privacidad aviso rgpd ley",
    nombre: "Páginas legales",
    que: "Aviso legal, privacidad y cookies con los datos del negocio y lo que de verdad usa su web.",
    dibujo: html`<div class="dib-legal"><b>Aviso legal</b><i></i><i></i><i></i><p><span>Rechazar</span><span>Aceptar</span></p></div>`,
  },
  {
    ruta: "entrega",
    fase: "hacer",
    palabras: "publicar guía manual lista terminar",
    nombre: "Entregar una web",
    que: "Lo que se olvida al publicar, comprobado solo, y una guía en PDF para que el cliente use su panel.",
    dibujo: html`<div class="dib-lista"><span class="si"><i></i>Tiene candado</span><span class="si"><i></i>Sale en Google</span><span><i></i>Probar el formulario</span></div>`,
  },
  {
    ruta: "resenas",
    fase: "hacer",
    palabras: "google opiniones estrellas qr",
    nombre: "Cartel para pedir reseñas",
    que: "Un cartel o tarjetas con un QR que abre la reseña en Google. Un detalle para dar al entregar la web.",
    dibujo: html`<div class="dib-resenas"><b>¿Has estado a gusto?</b>${crudo(qrSvg("https://g.page/r/x"))}</div>`,
  },
  {
    ruta: "demo",
    fase: "conseguir",
    palabras: "enseñar presentación demostración tribunal",
    nombre: "Enséñalo",
    que: "Un bar inventado que cualquiera puede romper delante de ti. El Guardián lo revisa en segundos, sin internet.",
    dibujo: html`<div class="dib-demo"><p>Casa Olmo</p><p class="roto">Restaurante Casa Ol</p></div>`,
  },
  {
    ruta: "fotos",
    fase: "llevar",
    palabras: "imágenes peso lenta rapidez velocidad comprimir",
    nombre: "Aligerar fotos",
    que: "Reduce de una vez las fotos que hacen lenta una web y encuentra las que ya nadie usa.",
    dibujo: html`<div class="dib-peso"><span style="--v:100%">5,2 MB</span><span class="bien" style="--v:16%">0,6 MB</span></div>`,
  },
];

const tarjetas = (hs: typeof HERRAMIENTAS) =>
  html`<ul class="herramientas de-${hs.length}">${hs.map((h) => html`<li data-palabras="${`${h.nombre} ${h.que} ${h.palabras}`}"><a class="herramienta" href="/herramientas/${h.ruta}"><div class="herramienta-dibujo" aria-hidden="true">${h.dibujo}</div><h3>${h.nombre}</h3><p>${h.que}</p></a></li>`)}</ul>`;

/**
 * Buscar, Tiempo y Carta necesitan el contenido de cada web, y la primera vez se baja de GitHub (2,4 s en el
 * ordenador de Marcos). Se adelanta al abrir la portada: cuando se elige una herramienta, ya está. Si falla no
 * pasa nada, porque la herramienta lo vuelve a pedir y es ella la que lo cuenta.
 */
export const adelantarHerramientas = () => Promise.allSettled(webs().flatMap((w) => [textosDe(w), versionesDe(w.repo)]));

export function portadaHerramientas(): string {
  void adelantarHerramientas();
  return pagina({
    titulo: "Herramientas",
    seccion: "herramientas",
    cuerpo: html`<div class="banda"><div class="encabezado"><div><h1>Herramientas</h1><p class="subtitulo">Trabajo que ya no haces a mano. Todo se propone en GitHub: nada cambia hasta que lo aceptas.</p></div></div></div>
      <div class="encontrar" data-encontrar hidden><label class="solo-lector" for="encontrar">Encontrar una herramienta</label><input type="search" id="encontrar" placeholder="¿Qué quieres hacer? Precios, cookies, cobrar…" autocomplete="off"><nav aria-label="Las que más usas"></nav></div>
      ${(Object.keys(FASES) as (keyof typeof FASES)[]).map((f) => html`<section class="fase-herramientas"><h2 class="grupo-herramientas">${FASES[f]}</h2>${tarjetas(HERRAMIENTAS.filter((h) => h.fase === f))}</section>`)}
      <p class="nota nada-encontrado" role="status" hidden>No hay ninguna con esa palabra. Prueba con otra o borra lo escrito para verlas todas.</p>`,
  });
}
