// ¿Cabe lo que hay en la web en su propio panel? Pages CMS comprueba la pantalla entera al guardar: si la web se entrega
// con un texto más largo de lo que admite su campo, o con más platos de los que caben, el cliente no puede guardar
// nada, tampoco un cambio de precio. Salió en el ensayo de un encargo entero (2026-12-24).
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { formatoDe, leerDatos } from "./cliente-torpe/datos.js";
import { archivoDelPanel, type CampoPanel } from "./cliente-torpe/panel.js";

/** Un valor contra lo que pide su campo. `donde`: los nombres que ve el cliente, uno dentro de otro. */
function mirar(campo: CampoPanel, valor: any, donde: string): string[] {
  const vacio = valor === undefined || valor === null || valor === "";
  if (campo.list) {
    const lista = Array.isArray(valor) ? valor : [], { min, max } = campo.list === true ? {} as { min?: number; max?: number } : campo.list;
    const suyos = lista.flatMap((v, i) => mirar({ ...campo, list: undefined }, v, `${donde} › ${i + 1}`));
    if (max && lista.length > max) return [`${donde}: hay ${lista.length} y caben ${max}`, ...suyos];
    if (min && lista.length < min) return [`${donde}: hay ${lista.length} y tiene que haber ${min}`, ...suyos];
    return suyos;
  }
  if (campo.type === "object") return (campo.fields ?? []).flatMap((c) => mirar(c, valor?.[c.name], `${donde} › ${c.label ?? c.name}`));
  if (vacio) return campo.required ? [`${donde}: falta, y es obligatorio`] : [];
  if (typeof valor !== "string") return [];
  const maximo = campo.options?.maxlength;
  if (maximo && valor.length > maximo) return [`${donde}: tiene ${valor.length} letras y caben ${maximo}`];
  const regla = typeof campo.pattern === "string" ? { regex: campo.pattern } : (campo.pattern as { regex: string; message?: string } | undefined);
  if (regla?.regex && !new RegExp(regla.regex).test(valor)) return [`${donde}: ${regla.message ? regla.message.charAt(0).toLowerCase() + regla.message.slice(1) : "no cumple la regla del panel"}`];
  return [];
}

/** Todo lo que el cliente no podría guardar tal y como está hoy la web. Vacío: todo cabe. */
export function fallosDelPanel(carpeta: string, archivoPanel: string): string[] {
  return (archivoDelPanel(join(carpeta, archivoPanel)).content ?? []).flatMap((e: any) => {
    const ruta = String(e.path ?? "").replace(/^\/+|\/+$/g, "");
    if (!ruta || !existsSync(join(carpeta, ruta))) return [];
    const archivos = e.type === "collection" ? readdirSync(join(carpeta, ruta)).filter((f) => /\.(md|mdx|json|ya?ml)$/.test(f)).map((f) => `${ruta}/${f}`) : [ruta];
    return archivos.flatMap((a) => mirar({ name: e.name, type: "object", fields: e.fields ?? [], list: e.list }, leerDatos(join(carpeta, a), formatoDe(a, e.format)), e.label ?? e.name));
  });
}
