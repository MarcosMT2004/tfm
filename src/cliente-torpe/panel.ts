// Lee el panel (.pages.yml de Pages CMS) y lo cruza con los datos reales (datos/*.json) para saber
// qué campos concretos puede tocar el cliente. Ejemplo: «pintura.json → series[0] → obras[0] → titulo».
import { readFileSync } from "node:fs";
import { join } from "node:path";
import YAML from "yaml";

export type Ruta = (string | number)[];

export interface CampoPanel {
  name: string;
  label?: string;
  type: string; // string, text, image, select, number, object…
  required?: boolean;
  list?: boolean;
  fields?: CampoPanel[];
  options?: { values?: string[] };
}

/** Un campo concreto que el cliente puede cambiar desde el panel. */
export interface Campo {
  archivo: string; // datos/pintura.json
  ruta: Ruta; // ["series", 0, "obras", 0, "titulo"]
  def: CampoPanel; // cómo lo describe el panel
}

export function rutaTexto(c: { archivo: string; ruta: Ruta }): string {
  const nombre = c.archivo.split("/").pop()!.replace(/\.json$/, "");
  return nombre + c.ruta.map((p) => (typeof p === "number" ? `[${p}]` : `.${p}`)).join("");
}

/**
 * Recorre el panel campo a campo. De cada lista solo se baja a su primer elemento: lo que rompe la
 * primera obra rompe igual la décima, y así el número de pruebas no se dispara.
 */
export function camposDelPanel(carpeta: string, archivoPanel: string): Campo[] {
  const panel = YAML.parse(readFileSync(join(carpeta, archivoPanel), "utf-8"));
  const campos: Campo[] = [];
  for (const entrada of panel.content ?? []) {
    if (entrada.type !== "file" || entrada.format !== "json") continue; // de momento, solo archivos JSON
    const datos = JSON.parse(readFileSync(join(carpeta, entrada.path), "utf-8"));
    recorrer(entrada.path, entrada.fields ?? [], datos, [], campos);
  }
  return campos;
}

function recorrer(archivo: string, defs: CampoPanel[], obj: any, base: Ruta, salida: Campo[]) {
  for (const def of defs) {
    const ruta = [...base, def.name];
    salida.push({ archivo, ruta, def });
    const valor = obj?.[def.name];
    if (def.type === "object" && def.fields) {
      if (def.list) {
        if (Array.isArray(valor) && valor.length > 0) recorrer(archivo, def.fields, valor[0], [...ruta, 0], salida);
      } else if (valor && typeof valor === "object") {
        recorrer(archivo, def.fields, valor, ruta, salida);
      }
    }
  }
}
