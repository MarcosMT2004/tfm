// Ronda 12: datos mal escritos que no rompen nada y por eso no se ven. La web se publica igual, pero nadie
// puede escribir a «hola bar.es» ni llamar a un teléfono de 8 cifras, y un gazpacho a 650 € espanta. Salió al
// comparar el Guardián con otras herramientas (src/estudio/comparativa.ts): él tampoco lo decía.
// Se sabe qué es cada campo por lo que tenía antes (un correo, un enlace…). Es un aviso leve: no frena.
import type { Aviso } from "./comprobaciones.js";

const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/;
const TELEFONO = /^(?:\+|00)?[\d\s().-]{9,20}$/;
const cifras = (t: string) => t.replace(/\D/g, "");
/** Las cifras sin el prefijo de España; undefined si es de otro país (allí pueden ser más o menos). */
const nacional = (t: string) => (/^\s*(\+|00)/.test(t) ? (/^\s*(\+|00)\s*34/.test(t) ? cifras(t).replace(/^(00)?34/, "") : undefined) : cifras(t));

/** «6,50», «15 €» o «1.200 €» como número; undefined si hay algo más que un precio. */
function precio(v: unknown): number | undefined {
  if (typeof v === "number") return v;
  const m = typeof v === "string" ? v.trim().match(/^(\d{1,3}(?:\.\d{3})+|\d+)(?:[.,](\d{1,2}))?\s*(?:€|euros?)?$/i) : null;
  return m ? Number(`${m[1].replace(/\./g, "")}.${m[2] ?? 0}`) : undefined;
}

function queLePasa(etiqueta: string, antes: unknown, despues: unknown): { que: string; hacer: string } | undefined {
  const a = typeof antes === "string" ? antes.trim() : "", d = typeof despues === "string" ? despues.trim() : "";
  const campo = etiqueta.split("›").pop()!.trim();
  if (d && (CORREO.test(a) || (!a && /^(correo|e-?mail)$/i.test(campo))))
    return CORREO.test(d) ? undefined : { que: `«${d}» no es un correo: nadie podrá escribirte`, hacer: "revisa que tenga la arroba y el final, como «hola@tuweb.es»" };
  if (d && /^https?:\/\/\S+$/i.test(a)) {
    const bien = /^(https?:\/\/[^\s/]+\.[^\s]+|[/#][^\s]*|mailto:\S+@\S+|tel:\S+|[\w-]+(\.[\w-]+)+(\/\S*)?)$/i.test(d);
    return bien ? undefined : { que: `«${d}» no es una dirección de internet: al pulsar no irá a ningún sitio`, hacer: "abre esa página en el navegador, copia la dirección de arriba y pégala entera" };
  }
  if (d && TELEFONO.test(a) && nacional(a)?.length === 9 && /^[+\d\s().-]+$/.test(d)) {
    const n = nacional(d);
    return n === undefined || n.length === 9 ? undefined : { que: `el teléfono «${d}» tiene ${n.length} cifras y en España son 9`, hacer: "cuenta las cifras y corrígelo" };
  }
  // sin moneda ni decimales, un número menor de 5 puede ser un orden o una cantidad: no se opina
  const [pa, pd] = [precio(antes), precio(despues)];
  const esPrecio = pa !== undefined && (pa >= 5 || /[€,]/.test(a));
  if (esPrecio && pa && pd && (pd / pa >= 10 || pa / pd >= 10)) return { que: `pasa de ${a || antes} a ${d || despues}`, hacer: "mira si falta o sobra una coma o un cero; si es a propósito, no hace falta nada" };
  return undefined;
}

export function avisosDeMalEscrito(cambios: { etiqueta: string; antes: any; despues: any }[]): Aviso[] {
  return cambios.flatMap((c) => {
    const p = queLePasa(c.etiqueta, c.antes, c.despues);
    return p ? [{ grave: false, donde: c.etiqueta, ...p }] : [];
  });
}
