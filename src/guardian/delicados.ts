// Mejora 5 de la ronda 6 (2026-12-16): cambios delicados con el visto bueno de Marcos.
//
// Hasta ahora todo era «se publica» o «se frena». Pero hay cambios que no rompen nada y que Marcos quiere
// ver antes: un precio, el teléfono, borrar una página entera. En Decap o Tina, TODO pasa por revisión
// (borrador → en revisión → listo), y es pesado. Aquí solo lo que Marcos marque en .guardian.json:
//   "delicados": ["precio", "teléfono", "borrar-paginas"]
// Cada palabra se busca, sin tildes ni mayúsculas, en el nombre del campo tal como lo ve el cliente
// («Carta › Platos › Precio») y en el nombre del dato («precio»). «borrar-paginas» = borrar una entrada.
// Si el cambio es delicado y no rompe nada, el Guardián no lo publica: se queda «esperando tu visto
// bueno» y Marcos lo publica con un botón en la app (lanza otra vez el Guardián con «aprobado»).
import type { Cambio, Diferencias } from "./cambios.js";
import { corto } from "./cambios.js";

const normalizar = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Lo delicado de un cambio, en frases («Carta › Precio: de «12 €» a «15 €»»). Vacío si no hay nada. */
export function cambiosDelicados(dif: Pick<Diferencias, "entradasBorradas" | "renombradas"> & { cambios: Pick<Cambio, "etiqueta" | "ruta" | "antes" | "despues">[] }, delicados: string[] | undefined): string[] {
  const palabras = (delicados ?? []).map(normalizar).filter((p) => p && p !== "borrar-paginas");
  const salida: string[] = [];
  if (palabras.length)
    for (const c of dif.cambios) {
      const donde = normalizar([c.etiqueta, ...c.ruta.filter((r) => typeof r === "string")].join(" "));
      if (palabras.some((p) => donde.includes(p))) salida.push(`${c.etiqueta}: de ${corto(c.antes)} a ${corto(c.despues)}`);
    }
  if ((delicados ?? []).some((d) => normalizar(d) === "borrar-paginas")) {
    const renombradas = new Set(dif.renombradas.map((r) => r.de));
    for (const e of dif.entradasBorradas) if (!renombradas.has(e)) salida.push(`Se borra la página «${e}»`);
  }
  return salida;
}
