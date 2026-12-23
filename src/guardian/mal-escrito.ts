// Ronda 12: datos mal escritos que no rompen nada y por eso no se ven. La web se publica igual, pero nadie
// puede escribir a «hola bar.es» ni llamar a un teléfono de 8 cifras, y un gazpacho a 650 € espanta. Salió al
// comparar el Guardián con otras herramientas (src/estudio/comparativa.ts): él tampoco lo decía.
// Se sabe qué es cada campo por lo que tenía antes (un correo, un enlace…). Un correo o un enlace
// que no lo son frenan (23-12): así no funcionan nunca. Un teléfono o un precio raros solo avisan: puede ser a propósito.
import type { Aviso } from "./comprobaciones.js";
import { DE_SU_ORDENADOR } from "./despistes.js";

const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/;
const TELEFONO = /^\(?(?:\+|00)?[\d\s().-]{9,20}$/;
const cifras = (t: string) => t.replace(/\D/g, "");
/** Las cifras sin el prefijo de España; undefined si es de otro país (allí pueden ser más o menos). */
const nacional = (t: string) => (/^[\s(]*(\+|00)/.test(t) ? (/^[\s(]*(\+|00)\s*34/.test(t) ? cifras(t).replace(/^(00)?34/, "") : undefined) : cifras(t));

/** «6,50», «15 €» o «1.200 €» como número; undefined si hay algo más que un precio. */
function precio(v: unknown): number | undefined {
  if (typeof v === "number") return v;
  const m = typeof v === "string" ? v.trim().match(/^(\d{1,3}(?:\.\d{3})+|\d+)(?:[.,](\d{1,2}))?\s*(?:€|euros?)?$/i) : null;
  return m ? Number(`${m[1].replace(/\./g, "")}.${m[2] ?? 0}`) : undefined;
}

/** ¿Es el mismo número con una sola cifra de más o de menos? */
function unaCifraDeDiferencia(a: string, d: string): boolean {
  const [corto, largo] = a.length < d.length ? [a, d] : [d, a];
  return largo.length - corto.length === 1 && [...largo].some((_, i) => largo.slice(0, i) + largo.slice(i + 1) === corto);
}

function queLePasa(etiqueta: string, antes: unknown, despues: unknown): { que: string; hacer: string; grave?: boolean } | undefined {
  const a = typeof antes === "string" ? antes.trim() : "", d = typeof despues === "string" ? despues.trim() : "";
  const campo = etiqueta.split("›").pop()!.trim();
  if (d && (CORREO.test(a) || (!a && /^(correo|e-?mail)$/i.test(campo))))
    // varios correos seguidos («a@bar.es, b@bar.es») o con el nombre delante también valen
    return d.split(/\s*[,;]\s*/).every((x) => CORREO.test(x.replace(/^.*<(.*)>$/, "$1"))) ? undefined : { grave: true, que: `«${d}» no es un correo: nadie podrá escribirte`, hacer: "revisa que tenga la arroba y el final, como «hola@tuweb.es»" };
  if (DE_SU_ORDENADOR.test(d)) return undefined; // lo explica mejor despistes.ts
  if (d && /^https?:\/\/\S+$/i.test(a)) {
    if (/^https?:\/\/\S*(?:…|\.{3})$/i.test(d)) return { grave: true, que: `«${d}» es una dirección recortada, con puntos suspensivos: al pulsar no irá a ningún sitio`, hacer: "abre esa página en el navegador, copia la dirección de arriba y pégala entera" };
    // lo que abre el navegador: una web (con espacios detrás también), una página de esta, un correo, un teléfono o WhatsApp
    const bien = /^(https?:\/\/[^\s/]+\.[^\s/]{2,}([/?#].*)?|\.{0,2}[/#?].*|mailto:\S+@\S+.*|(tel|sms|whatsapp|geo|maps|skype):.*\S|[\w-]+(\.[\w-]+)+([/?#].*)?)$/i.test(d);
    return bien ? undefined : { grave: /\s|^https?:/i.test(d), que: `«${d}» no es una dirección de internet: al pulsar no irá a ningún sitio`, hacer: "abre esa página en el navegador, copia la dirección de arriba y pégala entera" };
  }
  if (d && TELEFONO.test(a) && nacional(a)?.length === 9 && /^[+\d\s().-]+$/.test(d)) {
    const n = nacional(d);
    return n === undefined || n.length === 9 ? undefined : { que: `el teléfono «${d}» tiene ${n.length} cifras y en España son 9`, hacer: "cuenta las cifras y corrígelo" };
  }
  // de otro país no se sabe cuántas lleva, pero sí que es el de antes con una cifra de menos o de más
  if (d && cifras(a).length >= 9 && TELEFONO.test(a) && /^[+\d\s().-]+$/.test(d) && unaCifraDeDiferencia(cifras(a), cifras(d)))
    return { que: `al teléfono «${d}» parece que le ${cifras(d).length < cifras(a).length ? "falta" : "sobra"} una cifra: antes era «${a}»`, hacer: "cuenta las cifras y corrígelo" };
  // sin moneda ni decimales, un número menor de 5 puede ser un orden o una cantidad: no se opina
  const [pa, pd] = [precio(antes), precio(despues)];
  const esPrecio = pa !== undefined && (pa >= 5 || /[€,]/.test(a));
  if (esPrecio && pa && pd && (pd / pa >= 10 || pa / pd >= 10)) return { que: `pasa de ${a || antes} a ${d || despues}`, hacer: "mira si falta o sobra una coma o un cero; si es a propósito, no hace falta nada" };
  return undefined;
}

export function avisosDeMalEscrito(cambios: { etiqueta: string; antes: any; despues: any }[]): Aviso[] {
  // al cambiar el orden de una lista cada dato pasa a otro sitio: si ya estaba en la web, no está mal escrito
  const movido = (v: any) => cambios.some((o) => o.antes === v);
  return cambios.flatMap((c) => {
    if (movido(c.despues)) return [];
    const p = queLePasa(c.etiqueta, c.antes, c.despues);
    return p ? [{ grave: false, donde: c.etiqueta, ...p }] : [];
  });
}
