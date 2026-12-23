// Un mes con el Guardián: el guion. Lo que hace el cliente de un mesón inventado en noviembre, en orden. Si un cambio
// está bien, es un despiste o rompe la web se decide AQUÍ, por lo que hace el cliente y no por lo que diga el Guardián.
// Se escribió entero antes de pasarlo por primera vez.
import { rmSync, writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Tipo } from "./mes-cuentas.js";

/** La web tal como la ve el cliente en su panel. Cada función es UN guardado (Pages CMS hace un cambio por archivo). */
export interface Panel {
  carpeta: string;
  /** Una foto: las normales son «buena-1», «buena-2»…; las otras, como salen del móvil o de una subida que se corta. */
  foto: (cual: string) => Buffer;
}
export type Guardado = (p: Panel) => void;
export interface Sesion {
  id: string;
  dia: string; // día y hora de noviembre: «02T11:00»
  que: string;
  tipo: Tipo;
  pasos: Guardado[];
  /** Cómo lo arregla el cliente cuando se entera. */
  arreglo?: Guardado[];
  /** El panel se quedó abierto en la rama que no es: se guarda directamente en la web publicada. */
  directo?: true;
  /** No es del cliente: Marcos cambia el código de la web. */
  marcos?: true;
}

const cambia = (archivo: string, f: (d: any) => void): Guardado => (p) => {
  const ruta = join(p.carpeta, archivo);
  const d = JSON.parse(readFileSync(ruta, "utf-8"));
  f(d);
  writeFileSync(ruta, JSON.stringify(d, null, 2) + "\n");
};
const inicio = (f: (d: any) => void) => cambia("datos/inicio.json", f);
const carta = (f: (d: any) => void) => cambia("datos/carta.json", f);
const plato = (nombre: string, f: (x: any) => void) => carta((d) => d.platos.filter((x: any) => x.nombre === nombre).forEach(f));
const menu = (semana: string, primeros: string[], segundos: string[], postre: string, precio = "13,50") => cambia("datos/menu.json", (d) => Object.assign(d, { semana, primeros, segundos, postre, precio }));
const sube = (nombre: string, cual: string): Guardado => (p) => writeFileSync(join(p.carpeta, "img/subidas", nombre), p.foto(cual));
const borraFoto = (nombre: string): Guardado => (p) => rmSync(join(p.carpeta, "img/subidas", nombre), { force: true });
const evento = (id: string, d: object): Guardado => (p) => writeFileSync(join(p.carpeta, "eventos", `${id}.json`), JSON.stringify(d, null, 2) + "\n");
const editaEvento = (id: string, f: (d: any) => void) => cambia(`eventos/${id}.json`, f);
const borraEvento = (id: string): Guardado => (p) => rmSync(join(p.carpeta, "eventos", `${id}.json`), { force: true });
const F = "/img/subidas/";

export const GUION: Sesion[] = [
  { id: "menu-1", dia: "02T11:00", que: "cambia el menú de la semana", tipo: "bueno", pasos: [menu("Del 3 al 8 de noviembre", ["Judías con perdiz", "Ensalada de naranja", "Sopa castellana"], ["Albóndigas en salsa", "Bacalao con tomate", "Tortilla de patatas"], "Arroz con leche o fruta")] },
  { id: "precio-croquetas", dia: "03T10:20", que: "sube el precio de las croquetas de 8,50 a 9", tipo: "bueno", pasos: [plato("Croquetas de jamón", (x) => (x.precio = "9"))] },
  { id: "cata", dia: "03T17:05", que: "anuncia una cata de vinos con su foto", tipo: "bueno", pasos: [sube("cata.jpg", "buena-6"), evento("cata-de-vinos", { titulo: "Cata de vinos", fecha: "2026-11-13", foto: `${F}cata.jpg`, texto: "Cinco vinos de la cooperativa con quesos y embutido. Empieza a las ocho y media y cuesta 18 euros por persona." })] },
  { id: "magosto-2062", dia: "04T09:40", que: "anuncia el magosto y pone el año 2062", tipo: "despiste", pasos: [evento("magosto", { titulo: "Magosto en la plaza", fecha: "2062-11-14", foto: `${F}terraza.jpg`, texto: "Castañas asadas y vino nuevo para todo el que venga. Si llueve, lo hacemos dentro del mesón." })], arreglo: [editaEvento("magosto", (d) => (d.fecha = "2026-11-14"))] },
  { id: "magosto-bien", dia: "04T10:30", que: "corrige el año del magosto", tipo: "bueno", pasos: [editaEvento("magosto", (d) => (d.fecha = "2026-11-14"))] },
  { id: "horario-puente", dia: "05T12:00", que: "añade al horario que abre el lunes de puente", tipo: "bueno", pasos: [inicio((d) => (d.horario += "\nLunes 9 de noviembre abrimos por ser fiesta local"))] },
  { id: "borra-foto-cata", dia: "06T18:30", que: "limpia la biblioteca y borra la foto de la cata, que se está usando", tipo: "rompe", pasos: [borraFoto("cata.jpg")], arreglo: [sube("cata.jpg", "buena-6")] },
  { id: "presentacion", dia: "07T10:15", que: "reescribe la presentación", tipo: "bueno", pasos: [inicio((d) => (d.presentacion = "Somos una casa de comidas familiar desde 1974. Guisamos con leña de encina, compramos en la plaza y hacemos el pan y los postres cada mañana."))] },
  { id: "lema", dia: "08T19:00", que: "cambia la frase de la portada", tipo: "bueno", pasos: [inicio((d) => (d.lema = "Cocina de leña y pan de cada día"))] },
  { id: "menu-2", dia: "09T11:00", que: "cambia el menú de la semana", tipo: "bueno", pasos: [menu("Del 10 al 15 de noviembre", ["Cocido con su sopa", "Pimientos asados", "Crema de puerros"], ["Conejo al ajillo", "Trucha a la navarra", "Berenjenas rellenas"], "Flan o fruta")] },
  { id: "precio-195", dia: "10T09:50", que: "quiere poner el bacalao a 20,50 y escribe 205", tipo: "despiste", pasos: [plato("Bacalao al horno", (x) => (x.precio = "205"))], arreglo: [plato("Bacalao al horno", (x) => (x.precio = "20,50"))] },
  { id: "precio-bien", dia: "10T13:10", que: "corrige el precio del bacalao", tipo: "bueno", pasos: [plato("Bacalao al horno", (x) => (x.precio = "20,50"))] },
  { id: "galeria", dia: "11T17:30", que: "añade dos fotos a la galería", tipo: "bueno", pasos: [sube("horno.jpg", "buena-7"), sube("barra.jpg", "buena-8"), inicio((d) => d.galeria.push({ foto: `${F}horno.jpg`, alt: "El horno de leña encendido" }, { foto: `${F}barra.jpg`, alt: "La barra un domingo por la mañana" }))] },
  { id: "portada-cortada", dia: "12T09:10", que: "cambia la foto de portada y la subida se corta a medias", tipo: "rompe", pasos: [sube("portada-nueva.jpg", "cortada"), inicio((d) => (d.foto = `${F}portada-nueva.jpg`))], arreglo: [sube("portada-nueva.jpg", "buena-9")] },
  { id: "plato-nuevo", dia: "13T10:00", que: "añade un plato a la carta", tipo: "bueno", pasos: [carta((d) => d.platos.splice(5, 0, { nombre: "Setas a la plancha", precio: "13", detalle: "Las que traen del monte cada semana" }))] },
  { id: "borra-vendimia", dia: "13T10:40", que: "borra un evento que ya pasó", tipo: "bueno", pasos: [borraEvento("vendimia")] },
  { id: "aviso-descanso", dia: "14T12:00", que: "pone el aviso de que cierra unos días", tipo: "bueno", pasos: [cambia("public/aviso.json", (d) => Object.assign(d, { texto: "Cerramos por descanso del 24 al 26 de noviembre", desde: "2026-11-16", hasta: "2026-11-26" }))] },
  { id: "menu-3", dia: "16T11:00", que: "cambia el menú de la semana", tipo: "bueno", pasos: [menu("Del 17 al 22 de noviembre", ["Potaje de garbanzos", "Escalivada", "Sopa de ajo"], ["Rabo de toro", "Lubina al horno", "Setas con huevo"], "Tarta de manzana o fruta", "14")] },
  { id: "nota-postre", dia: "16T11:30", que: "deja una nota sin quitar en el postre del menú", tipo: "despiste", pasos: [cambia("datos/menu.json", (d) => (d.postre = "PONER AQUI EL POSTRE"))], arreglo: [cambia("datos/menu.json", (d) => (d.postre = "Tarta de manzana o fruta"))] },
  { id: "telefono", dia: "17T16:00", que: "cambia de teléfono y se olvida del botón de llamar", tipo: "despiste", pasos: [inicio((d) => (d.telefono = "600 300 400"))], arreglo: [inicio((d) => (d.enlace_contacto = "tel:600300400"))] },
  { id: "telefono-boton", dia: "17T16:40", que: "corrige el teléfono del botón", tipo: "bueno", pasos: [inicio((d) => (d.enlace_contacto = "tel:600300400"))] },
  { id: "whatsapp", dia: "18T10:10", que: "pega en el magosto un mensaje de WhatsApp con la hora y el nombre", tipo: "despiste", pasos: [editaEvento("magosto", (d) => (d.texto = "[15/11/26, 20:41:07] Ana: Gracias a todos los que vinisteis al magosto. El año que viene, más castañas."))], arreglo: [editaEvento("magosto", (d) => (d.texto = "Gracias a todos los que vinisteis al magosto. El año que viene, más castañas."))] },
  { id: "setas-gps", dia: "19T17:20", que: "anuncia unas jornadas con una foto del móvil que lleva la ubicación", tipo: "despiste", pasos: [sube("setas.jpg", "gps"), evento("jornadas-de-setas", { titulo: "Jornadas de setas", fecha: "2026-11-27", foto: `${F}setas.jpg`, texto: "Níscalos, boletus y setas de cardo durante dos fines de semana. Hay menú especial con tres platos y postre." })], arreglo: [sube("setas.jpg", "buena-10")] },
  { id: "foto-iphone", dia: "20T09:30", que: "cambia la foto de la cata por una de iPhone que solo se llama .jpg", tipo: "rompe", pasos: [sube("cata-2.jpg", "heic"), editaEvento("cata-de-vinos", (d) => (d.foto = `${F}cata-2.jpg`))], arreglo: [sube("cata-2.jpg", "buena-11")] },
  { id: "tres-precios", dia: "21T10:00", que: "sube tres precios un poco", tipo: "bueno", pasos: [carta((d) => { for (const [n, v] of [["Chuletón", "29,50"], ["Carrilleras", "16,50"], ["Queso curado", "11,50"]]) d.platos.find((x: any) => x.nombre === n).precio = v; })] },
  { id: "alergenos", dia: "21T10:30", que: "añade a la nota de la carta lo de los alérgenos", tipo: "bueno", pasos: [carta((d) => (d.nota = "Pan y aperitivo incluidos. Si tienes alguna alergia, dínoslo y te decimos qué puedes tomar."))] },
  { id: "ordena-carta", dia: "22T18:00", que: "sube las carrilleras al principio de la carta", tipo: "bueno", pasos: [carta((d) => { const i = d.platos.findIndex((x: any) => x.nombre === "Carrilleras"); d.platos.unshift(...d.platos.splice(i, 1)); })] },
  { id: "menu-4", dia: "23T11:00", que: "cambia el menú de la semana, que tiene menos platos", tipo: "bueno", pasos: [menu("Viernes 27 a domingo 29 de noviembre", ["Crema de setas", "Migas"], ["Cordero guisado", "Dorada al horno"], "Cuajada o fruta", "14")] },
  { id: "codigo-marcos", dia: "24T09:00", que: "Marcos cambia un color en el código", tipo: "bueno", marcos: true, pasos: [(p) => { const f = join(p.carpeta, "css/estilo.css"); writeFileSync(f, readFileSync(f, "utf-8").replace("--raya: #dcd9cf", "--raya: #d3cfc2")); }] },
  { id: "directo-bueno", dia: "25T12:00", que: "guarda en la rama publicada: cambia el texto de contacto", tipo: "bueno", directo: true, pasos: [inicio((d) => (d.contacto = "Reserva por teléfono, mejor antes de las doce."))] },
  { id: "directo-malo", dia: "25T18:00", que: "guarda en la rama publicada: borra una foto que sale en la galería", tipo: "rompe", directo: true, pasos: [borraFoto("horno.jpg")], arreglo: [sube("horno.jpg", "buena-7")] },
  { id: "cenas-empresa", dia: "26T10:00", que: "anuncia las cenas de empresa", tipo: "bueno", pasos: [evento("cenas-de-empresa", { titulo: "Cenas de empresa", fecha: "2026-12-04", foto: `${F}barra.jpg`, texto: "Todos los viernes y sábados de diciembre, menú cerrado para grupos de diez o más. Se reserva con una semana y se paga la mitad al reservar." })] },
  { id: "duplicado", dia: "26T10:20", que: "guarda dos veces el mismo evento", tipo: "despiste", pasos: [evento("cenas-de-empresa-1", { titulo: "Cenas de empresa", fecha: "2026-12-04", foto: `${F}barra.jpg`, texto: "Todos los viernes y sábados de diciembre, menú cerrado para grupos de diez o más. Se reserva con una semana y se paga la mitad al reservar." })], arreglo: [borraEvento("cenas-de-empresa-1")] },
  { id: "borra-duplicado", dia: "27T09:30", que: "borra el evento repetido", tipo: "bueno", pasos: [borraEvento("cenas-de-empresa-1")] },
  { id: "precio-flan", dia: "27T12:30", que: "sube el precio del flan de 4,50 a 5", tipo: "bueno", pasos: [plato("Flan de la casa", (x) => (x.precio = "5"))] },
  { id: "foto-27mb", dia: "28T10:00", que: "cambia la foto de portada por una de 27 MB, tal como sale de la cámara", tipo: "rompe", pasos: [sube("navidad.png", "pesada"), inicio((d) => Object.assign(d, { foto: `${F}navidad.png`, foto_alt: "El salón con los adornos de Navidad" }))], arreglo: [sube("navidad.jpg", "buena-12"), borraFoto("navidad.png"), inicio((d) => Object.assign(d, { foto: `${F}navidad.jpg`, foto_alt: "El salón con los adornos de Navidad" }))] },
  { id: "horario-diciembre", dia: "28T17:00", que: "cambia el horario para diciembre", tipo: "bueno", pasos: [inicio((d) => (d.horario = "Martes a domingo: 13:00 a 16:30\nJueves, viernes y sábado: también de 20:30 a 23:30\nLunes cerrado, menos el 7 de diciembre"))] },
  { id: "lema-navidad", dia: "29T19:00", que: "pone una frase de Navidad en la portada", tipo: "bueno", pasos: [inicio((d) => (d.lema = "Reserva ya tu comida de Navidad"))] },
  { id: "menu-5", dia: "30T11:00", que: "cambia el menú de la semana", tipo: "bueno", pasos: [menu("Del 1 al 6 de diciembre", ["Alubias blancas", "Ensalada templada", "Caldo gallego"], ["Codillo asado", "Rape a la marinera", "Calabacines rellenos"], "Natillas o fruta", "14")] },
  { id: "limpia-fotos", dia: "30T18:00", que: "borra dos fotos viejas que ya no usa nadie", tipo: "bueno", pasos: [borraFoto("antigua.jpg"), borraFoto("portada.jpg")] },
];
