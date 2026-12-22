// Mejora 2 de la segunda tanda (2026-12-16): arreglo con un clic.
//
// Cuando el Guardián frena un cambio (o avisa de una foto), prepara él mismo el arreglo y lo deja en el
// artefacto de GitHub: la carpeta `arreglo/` con los archivos ya arreglados y `arreglo.json` con lo que hizo.
// La app enseña «Arreglar» y abre una pull request a la rama del cliente; Marcos la mira y la acepta. Nada se
// cambia solo.
//   - Un texto que rompe la web: se recorta por la última palabra que cabe. Se prueba generando la web en la
//     copia, como mucho unas pocas veces (búsqueda binaria), para no gastar minutos.
//   - Una foto con ubicación, de lado o enorme: se rehace en el navegador (Chromium, sin librerías): 2.000 px
//     como mucho, derecha, y sin los datos EXIF (al volver a guardarla se pierden, con la ubicación dentro).
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, extname } from "node:path";
import { chromium } from "playwright";
import type { DatosFoto } from "./fotos.js";

export const LADO_ARREGLO = 2000; // píxeles del lado largo de una foto rehecha (de sobra para una pantalla)
const LADO_GRANDE = 2500; // a partir de aquí (o de PESO_GRANDE) se propone reducirla
const PESO_GRANDE = 3 * 1024 * 1024;

/**
 * El texto con sus `n` primeras palabras (o letras, si es una sola palabra larga), sin coma ni punto
 * colgando, y «…» si se ha cortado.
 */
export function textoRecortado(texto: string, n: number, por: "palabras" | "letras" = "palabras"): string {
  const t = texto.trim();
  const trozos = por === "letras" ? [...t] : t.split(/\s+/);
  if (n >= trozos.length) return texto;
  let t2 = trozos.slice(0, n).join(por === "letras" ? "" : " ");
  // sin palabras sueltas al final que dejan la frase colgando («Pintura y…»), salvo si es lo único que queda
  if (por === "palabras") t2 = t2.replace(/(.+?)\s+(y|e|o|u|ni|de|del|la|el|los|las|en|con|a|al|por|para|que|un|una)$/i, "$1");
  return t2.replace(/[\s,.;:–—-]+$/, "") + "…";
}

/**
 * El mayor número de palabras (de `total`, que sí rompe) con el que la web no se rompe, con `intentos`
 * pruebas como mucho (búsqueda binaria). undefined si no se encuentra ninguno que no rompa.
 */
export async function buscarCorte(total: number, rompe: (palabras: number) => Promise<boolean>, intentos = 4): Promise<number | undefined> {
  let [bien, mal] = [0, total]; // con `bien` palabras no rompe (0 = aún no se sabe), con `mal` sí
  let mejor: number | undefined;
  for (let i = 0; i < intentos && mal - bien > 1; i++) {
    const medio = Math.floor((bien + mal) / 2);
    if (medio < 1) break;
    if (await rompe(medio)) mal = medio;
    else [bien, mejor] = [medio, medio];
  }
  return mejor;
}

/** Qué se arreglaría rehaciendo la foto (vacío si no hace falta o no se puede: HEIC, formatos raros). */
export function fotoAArreglar(f: DatosFoto): string[] {
  if (f.formato !== "jpg" && f.formato !== "png") return [];
  const que: string[] = [];
  if (f.gps) que.push("quitar la ubicación");
  if (f.giro !== 1) que.push("ponerla derecha");
  if (Math.max(f.ancho, f.alto) > LADO_GRANDE || f.bytes > PESO_GRANDE) que.push(`reducirla a ${LADO_ARREGLO} píxeles`);
  return que;
}

// Se manda como texto al navegador (con tsx, una función se transforma y allí falla: ver detector.ts).
const REHACER = `async ([src, ladoMax, tipo]) => {
  const img = new Image();
  await new Promise((ok, mal) => { img.onload = ok; img.onerror = mal; img.src = src; });
  // Chromium ya pone la foto derecha según su EXIF (image-orientation: from-image)
  const escala = Math.min(1, ladoMax / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement("canvas");
  c.width = Math.round(img.naturalWidth * escala);
  c.height = Math.round(img.naturalHeight * escala);
  const x = c.getContext("2d");
  x.imageSmoothingQuality = "high";
  x.drawImage(img, 0, 0, c.width, c.height);
  return { datos: c.toDataURL(tipo, 0.85), ancho: c.width, alto: c.height };
}`;

/** Rehace una foto (JPG o PNG) en `salida`: más pequeña si hace falta, derecha y sin EXIF. */
export async function rehacerFoto(entrada: string, salida: string, ladoMax = LADO_ARREGLO): Promise<{ ancho: number; alto: number; bytes: number }> {
  const png = extname(entrada).toLowerCase() === ".png";
  const src = `data:image/${png ? "png" : "jpeg"};base64,${readFileSync(entrada).toString("base64")}`;
  const navegador = await chromium.launch();
  try {
    const page = await navegador.newPage();
    const r = (await page.evaluate(`(${REHACER})(${JSON.stringify([src, ladoMax, png ? "image/png" : "image/jpeg"])})`)) as { datos: string; ancho: number; alto: number };
    mkdirSync(dirname(salida), { recursive: true });
    writeFileSync(salida, Buffer.from(r.datos.split(",")[1], "base64"));
    return { ancho: r.ancho, alto: r.alto, bytes: statSync(salida).size };
  } finally {
    await navegador.close();
  }
}

/** Lo que va en arreglo.json (y, resumido, en resultado.json para la app). */
export interface Arreglo {
  /** `repetido`: no se recorta, se pone el dato nuevo (teléfono, correo…) que el cliente solo cambió en un sitio. */
  textos: { etiqueta: string; archivo: string; antes: string; propuesto: string; repetido?: string }[];
  fotos: { archivo: string; que: string[]; antes: { ancho: number; alto: number; bytes: number }; despues: { ancho: number; alto: number; bytes: number } }[];
  /** Huella de git de cada archivo tal como lo guardó el cliente: si en GitHub ya no es esa, el arreglo no vale. */
  huellas: Record<string, string>;
}

const tamano = (b: number) => (b >= 1048576 ? `${(b / 1048576).toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

/** La huella que GitHub da a un archivo (sha1 de «blob <tamaño>\0» + el archivo): la app la compara sin bajarlo. */
export function huellaGit(datos: Buffer): string {
  return createHash("sha1").update(Buffer.concat([Buffer.from(`blob ${datos.length}\0`), datos])).digest("hex");
}

/** Frases cortas para la app: «Recortar Portada › Lema a 12 palabras», «Rehacer foto.jpg: quitar la ubicación». */
export function frasesDelArreglo(a: Pick<Arreglo, "textos" | "fotos">): string[] {
  return [
    ...a.textos.map((t) => t.repetido ? `Poner ${t.repetido} también en «${t.etiqueta}»` : `Recortar «${t.etiqueta}» a «${t.propuesto}»`),
    ...a.fotos.map((f) => `Rehacer la foto «${f.archivo.split("/").pop()}»: ${f.que.join(", ")} (${tamano(f.antes.bytes)} → ${tamano(f.despues.bytes)})`),
  ];
}
