// La foto de la portada de cada web para su tarjeta de «Mis webs» (22-12-2026).
// La hace la app en este ordenador, una vez al día, abriendo la portada publicada como cualquier visita: solo
// mira, no escribe ni prueba nada en ella. Nunca se espera por la foto: se enseña la que haya y la nueva se hace
// por detrás, de una en una.
import { existsSync, mkdirSync, renameSync, statSync } from "node:fs";
import { join } from "node:path";
import { modoSinInternet } from "./github.js";

const CARPETA = join("datos", "cache", "miniaturas"); // fuera de git: son fotos de webs de clientes
const UN_DIA = 24 * 3600 * 1000;
const UNA_HORA = 3600 * 1000;

type Hacer = (url: string, archivo: string) => Promise<void>;

let camara: Hacer | undefined; // apagada hasta que se enciende la app: así las pruebas no abren webs de clientes
/** La enciende el servidor al arrancar. */
export const encenderFotos = () => void (camara = fotografiar);

const intentos = new Map<string, number>(); // cuándo se intentó la última vez, para no insistir si la web no abre
let cola: Promise<void> = Promise.resolve();

export const archivoMiniatura = (id: string, carpeta = CARPETA) => join(carpeta, `${id}.jpg`);

/** El archivo con la foto de una web, si ya la hay. Si falta o es de ayer, encarga una nueva por detrás. */
export function pedirMiniatura(id: string, url: string | undefined, { carpeta = CARPETA, hacer = camara } = {}): string | undefined {
  const archivo = archivoMiniatura(id, carpeta);
  const hay = existsSync(archivo);
  const vieja = !hay || Date.now() - statSync(archivo).mtimeMs > UN_DIA;
  const reciente = Date.now() - (intentos.get(archivo) ?? 0) < UNA_HORA;
  if (hacer && url && /^https?:\/\//.test(url) && vieja && !reciente && !modoSinInternet()) {
    intentos.set(archivo, Date.now());
    cola = cola.then(async () => {
      try {
        mkdirSync(carpeta, { recursive: true });
        await hacer(url, archivo);
      } catch {
        /* la web no abre o no hay navegador: se queda la foto que hubiera, o la inicial */
      }
    });
  }
  return hay ? archivo : undefined;
}

/** Espera a que acaben las fotos encargadas (para las pruebas). */
export const esperarMiniaturas = () => cola;

/** Abre la portada en un navegador y guarda lo que se ve al entrar. */
export async function fotografiar(url: string, archivo: string): Promise<void> {
  const { chromium } = await import("playwright");
  const navegador = await chromium.launch();
  try {
    // el tamaño de un portátil: la tarjeta la enseña en pequeño
    const pagina = await navegador.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
    await pagina.goto(url, { waitUntil: "load", timeout: 30_000 });
    await pagina.waitForTimeout(800); // letras y fotos de la portada
    const provisional = `${archivo}.nueva`; // si se corta a medias, no pisa la buena
    await pagina.screenshot({ path: provisional, type: "jpeg", quality: 80 });
    renameSync(provisional, archivo);
  } finally {
    await navegador.close();
  }
}
