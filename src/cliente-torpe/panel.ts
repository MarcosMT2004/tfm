// Lee el panel (.pages.yml de Pages CMS) y lo cruza con los datos reales para saber qué campos concretos
// puede tocar el cliente. Ejemplo: «datos/pintura.json → series[0] → obras[0] → titulo».
//
// Entiende las dos clases de contenido de Pages CMS:
//   - file: un archivo concreto (datos/inicio.json, src/content/donnees/mairie.yml, una página .md)
//   - collection: una carpeta con una entrada por archivo (noticias, proyectos…). Se prueba la primera.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import YAML from "yaml";
import { Formato, formatoDe, leerDatos } from "./datos.js";

export type Ruta = (string | number)[];

export interface CampoPanel {
  name: string;
  label?: string;
  type: string; // string, text, rich-text, image, file, select, number, boolean, date, reference, object…
  required?: boolean;
  list?: boolean | { min?: number; max?: number };
  fields?: CampoPanel[];
  readonly?: boolean;
  options?: { values?: (string | { value: string })[]; maxlength?: number; minlength?: number; min?: number; max?: number; media?: string; maxsize?: string | number };
  pattern?: string | { regex: string };
}

export interface Medio {
  input: string; // carpeta donde se guardan las subidas (assets/images)
  output: string; // cómo se escribe la ruta en los datos (/assets/images)
}

/** Un campo concreto que el cliente puede cambiar desde el panel. */
export interface Campo {
  archivo: string; // ruta del archivo de datos, relativa a la web
  formato: Formato;
  ruta: Ruta; // ["series", 0, "obras", 0, "titulo"]
  def: CampoPanel; // cómo lo describe el panel
  medio: Medio; // dónde van las fotos de este campo
  /** Dónde está la definición en .pages.yml: posición en «content» y nombres de los campos hasta él. */
  defRuta: { entrada: number; nombres: string[] };
}

export interface Panel {
  campos: Campo[];
  archivos: { archivo: string; formato: Formato }[];
  medios: Medio[];
}

export function rutaTexto(c: { archivo: string; ruta: Ruta }): string {
  const nombre = c.archivo.split("/").pop()!.replace(/\.(json|ya?ml|mdx?)$/, "");
  return nombre + c.ruta.map((p) => (typeof p === "number" ? `[${p}]` : `.${p}`)).join("");
}

/**
 * Cómo se escribe la ruta de una foto en los datos. Lo normal es desde la raíz («/img»), pero en Astro se
 * usa una relativa a la entrada («../../assets/images»): esa se deja tal cual (con «/» delante, Astro no
 * encuentra la foto y la web no se publica).
 */
function salidaDe(output: string): string {
  const sinFinal = String(output).replace(/\/+$/, "");
  if (!sinFinal) return ""; // en la raíz: «/foto.jpg» (con «/» quedaría «//foto.jpg», que es otra web)
  return sinFinal.startsWith(".") ? sinFinal : "/" + sinFinal.replace(/^\/+/, "");
}

/** Lee el texto de .pages.yml igual que Pages CMS: con js-yaml en modo «json», donde una clave repetida
 *  no es un error y gana la última. Con el YAML estricto, el Guardián se caía en una web real (estudio,
 *  ampliación 1) que tenía «content:» dos veces y cuyo panel funcionaba sin problema. */
export function textoDelPanel(texto: string): any {
  try {
    return YAML.parse(texto, { uniqueKeys: false });
  } catch (e) {
    const linea = (e as YAML.YAMLParseError).linePos?.[0].line;
    if (!linea) throw e;
    throw new Error(`El archivo del panel (.pages.yml) está mal escrito en la línea ${linea}: «${texto.split(/\r?\n/)[linea - 1].trim()}». Qué hacer: corrige esa línea y vuelve a probar.`);
  }
}

/** Lee el archivo .pages.yml de una carpeta (ver textoDelPanel). */
export function archivoDelPanel(ruta: string): any {
  return textoDelPanel(readFileSync(ruta, "utf-8"));
}

export function leerPanel(carpeta: string, archivoPanel: string): Panel {
  const panel = archivoDelPanel(join(carpeta, archivoPanel));
  const limpia = (p: string) => p.replace(/^\/+|\/+$/g, "");
  const listaMedios = (Array.isArray(panel.media) ? panel.media : panel.media ? [panel.media] : []).map((m: any) =>
    typeof m === "string" ? { name: "", input: limpia(m), output: "/" + limpia(m) } : { name: m.name ?? "", input: limpia(m.input), output: salidaDe(m.output ?? m.input) },
  );
  const medioPorDefecto: Medio = listaMedios[0] ?? { input: "img", output: "/img" };
  const medios = new Map<string, Medio>(listaMedios.map((m: any) => [m.name, m]));

  const campos: Campo[] = [];
  const archivos: { archivo: string; formato: Formato }[] = [];
  for (const [nEntrada, entrada] of (panel.content ?? []).entries()) {
    let archivo: string | undefined;
    if (entrada.type === "file") archivo = limpia(entrada.path);
    else if (entrada.type === "collection") {
      const dir = join(carpeta, limpia(entrada.path));
      if (!existsSync(dir)) continue;
      const primero = readdirSync(dir).filter((f) => /\.(md|mdx|json|ya?ml)$/.test(f)).sort()[0];
      if (primero) archivo = `${limpia(entrada.path)}/${primero}`;
    }
    if (!archivo || !existsSync(join(carpeta, archivo))) continue;
    const formato = formatoDe(archivo, entrada.format);
    archivos.push({ archivo, formato });
    const datos = leerDatos(join(carpeta, archivo), formato);
    const medio = (def: CampoPanel) => medios.get(def.options?.media ?? "") ?? medioPorDefecto;
    // un archivo que es una lista entera («list: true» en la entrada, como datos/noticias.json): se baja
    // a su primer elemento, como en las listas de dentro (si no, el cambio iría a la lista y no se vería)
    const enLista = entrada.list && Array.isArray(datos);
    if (enLista && !datos.length) continue;
    recorrer(archivo, formato, entrada.fields ?? [], enLista ? datos[0] : datos, enLista ? [0] : [], campos, medio, { entrada: nEntrada as number, nombres: [] });
  }
  return { campos, archivos, medios: listaMedios.length ? listaMedios : [medioPorDefecto] };
}

/** De cada lista solo se baja a su primer elemento: lo que rompe la primera obra rompe igual la décima. */
function recorrer(archivo: string, formato: Formato, defs: CampoPanel[], obj: any, base: Ruta, salida: Campo[], medio: (d: CampoPanel) => Medio, defBase: Campo["defRuta"]) {
  for (const def of defs) {
    const ruta = [...base, def.name];
    const defRuta = { entrada: defBase.entrada, nombres: [...defBase.nombres, def.name] };
    salida.push({ archivo, formato, ruta, def, medio: medio(def), defRuta });
    const valor = obj?.[def.name];
    if (def.type === "object" && def.fields) {
      if (def.list) {
        if (Array.isArray(valor) && valor.length > 0) recorrer(archivo, formato, def.fields, valor[0], [...ruta, 0], salida, medio, defRuta);
      } else if (valor && typeof valor === "object") {
        recorrer(archivo, formato, def.fields, valor, ruta, salida, medio, defRuta);
      }
    }
  }
}
