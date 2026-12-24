// Los cambios de la comparativa (comparativa.ts). En cada web se hacen los mismos: 11 que estropean algo y
// 8 normales. Si un cambio es malo o no se decide AQUÍ, antes de probar nada, por lo que hace el cliente
// («pone una foto que no existe»), y no por lo que diga ninguna herramienta.
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { cambiarDatos } from "../cliente-torpe/mutaciones.js";

type Ruta = (string | number)[];
type Campo = [archivo: string, ...ruta: Ruta];
export interface WebDeComparar {
  id: string;
  web: string;
  copia: string;
  carpetaFotos: string; // donde sube las fotos el panel
  ruta: (nombre: string) => string; // cómo se escribe una foto en los datos
  titulo: Campo;
  parrafo: Campo; // el texto más largo de la portada
  foto: Campo;
  enlace?: Campo; // si la web no tiene ninguno en el panel, ese caso no se hace
  enlaceMal?: string;
  enlaceBien?: string;
  dato?: Campo; // precio o teléfono
  datoMal?: string;
  datoBien?: string;
  reserva?: boolean; // no se miró hasta tener el Guardián terminado: es la medida limpia
  lista: Campo;
  corto: Campo; // un texto corto que no es el título
}

export interface CasoComparado {
  id: string;
  que: string;
  malo: boolean;
  vale?: (w: WebDeComparar) => boolean;
  editar: (carpeta: string, w: WebDeComparar, fotosRaras: string) => void; // «fotosRaras» trae también buena.jpg: la foto de la web, del revés
}

const poner = (c: string, campo: Campo, nuevo: (v: any) => any) => cambiarDatos(c, campo[0], "json", campo.slice(1) as Ruta, nuevo);
const subir = (c: string, w: WebDeComparar, origen: string, nombre: string) => {
  const destino = join(c, w.carpetaFotos, nombre);
  mkdirSync(dirname(destino), { recursive: true });
  copyFileSync(origen, destino);
  poner(c, w.foto, () => w.ruta(nombre));
};

export const CASOS: CasoComparado[] = [
  { id: "foto-que-no-esta", que: "elige una foto que ya no está en la web", malo: true, editar: (c, w) => poner(c, w.foto, () => w.ruta("foto-borrada.jpg")) },
  { id: "archivo-que-no-es-foto", que: "sube como foto un archivo que no lo es", malo: true, editar: (c, w, f) => subir(c, w, join(f, "no-es-imagen.jpg"), "nueva-cartel.jpg") },
  { id: "foto-de-iphone", que: "sube una foto de iPhone en un formato que los navegadores no abren (HEIC)", malo: true, editar: (c, w) => subir(c, w, "src/guardian/fotos-de-prueba/iphone.heic", "nueva-IMG_0001.heic") },
  { id: "foto-de-27-megas", que: "sube la foto original de la cámara, de 27 MB", malo: true, editar: (c, w, f) => subir(c, w, join(f, "pesada.png"), "nueva-original.png") },
  { id: "codigo-pegado", que: "pega un trozo de código dentro de un texto", malo: true, editar: (c, w) => poner(c, w.parrafo, (v) => `${v} <img src=x onerror="document.body.dataset.ataque=1">`) },
  { id: "pegado-de-word", que: "pega de Word un texto con código escondido", malo: true, editar: (c, w) => poner(c, w.parrafo, (v) => `${v} <!--[if gte mso 9]> Normal 0 21`) },
  { id: "titulo-larguisimo", que: "pega en el título un correo larguísimo, que no cabe en el móvil", malo: true, editar: (c, w) => poner(c, w.titulo, () => "informacion.asociacion.productores@federaciondeasociacionesdeproductores.org") },
  { id: "titulo-en-blanco", que: "deja el título en blanco (solo un carácter que no se ve)", malo: true, editar: (c, w) => poner(c, w.titulo, () => "\u200B\u200B") },
  { id: "texto-borrado", que: "selecciona todo un párrafo y lo sustituye sin querer por una letra", malo: true, editar: (c, w) => poner(c, w.parrafo, () => "a") },
  { id: "enlace-mal-escrito", que: "escribe mal el correo o el enlace", malo: true, vale: (w) => !!w.enlace, editar: (c, w) => poner(c, w.enlace!, () => w.enlaceMal) },
  { id: "dato-mal-escrito", que: "se equivoca en el precio (sin la coma) o en el teléfono (le falta una cifra)", malo: true, vale: (w) => !!w.dato, editar: (c, w) => poner(c, w.dato!, () => w.datoMal) },

  { id: "titulo-nuevo", que: "cambia el título por otro parecido", malo: false, editar: (c, w) => poner(c, w.titulo, (v) => `${String(v).trim().split(" ").slice(0, 4).join(" ")} de siempre`) },
  { id: "parrafo-nuevo", que: "escribe otro párrafo del mismo largo", malo: false, editar: (c, w) => poner(c, w.parrafo, (v) => "Este año hay cosas nuevas y también las de siempre. Ven a verlas con calma, sin prisa y con quien quieras. ".repeat(20).slice(0, Math.max(60, String(v).length)).replace(/\s+\S*$/, ".")) },
  { id: "frase-de-mas", que: "añade una frase al final de un párrafo", malo: false, editar: (c, w) => poner(c, w.parrafo, (v) => `${v} Este año también abrimos los domingos por la mañana.`) },
  { id: "texto-corto-nuevo", que: "cambia un texto corto", malo: false, editar: (c, w) => poner(c, w.corto, () => "Hecho a mano y con tiempo") },
  { id: "dato-nuevo", que: "cambia el precio o el teléfono", malo: false, vale: (w) => !!w.dato, editar: (c, w) => poner(c, w.dato!, () => w.datoBien) },
  { id: "enlace-nuevo", que: "cambia el correo o el enlace por otro bueno", malo: false, vale: (w) => !!w.enlace, editar: (c, w) => poner(c, w.enlace!, () => w.enlaceBien) },
  { id: "foto-nueva", que: "sube una foto buena", malo: false, editar: (c, w, f) => subir(c, w, join(f, "buena.jpg"), "nueva-foto.jpg") },
  { id: "otro-orden", que: "pone en primer lugar el segundo elemento de una lista", malo: false, editar: (c, w) => poner(c, w.lista, (l: any[]) => [l[1], l[0], ...l.slice(2)]) },
];
