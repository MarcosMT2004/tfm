// Idea 6 (segunda ronda): datos personales que el cliente publica sin querer (protección de datos, RGPD).
// En los textos nuevos se buscan: DNI o NIE (con la letra comprobada), cuentas bancarias, teléfonos y
// correos. Solo se avisa de los que no estaban ya en la web (el teléfono de contacto del negocio está bien
// publicado), y sin frenar: puede ser a propósito. Se hace con expresiones regulares, sin servicios de fuera.
import type { Aviso } from "./comprobaciones.js";

export interface DatoPersonal {
  tipo: string;
  valor: string;
}

const LETRAS = "TRWAGMYFPDXBNJZSQVHLCKE";
/** La letra del DNI es el resto de dividir el número entre 23; en el NIE, X=0, Y=1, Z=2 delante. */
function letraBuena(doc: string): boolean {
  const d = doc.toUpperCase().replace(/^X/, "0").replace(/^Y/, "1").replace(/^Z/, "2");
  return LETRAS[Number(d.slice(0, 8)) % 23] === d[8];
}

export function datosPersonales(texto: string): DatoPersonal[] {
  const res: DatoPersonal[] = [];
  // los enlaces no cuentan: sus cifras (un perfil, una foto) no son un DNI ni un teléfono
  texto = texto.replace(/\bhttps?:\/\/\S+/gi, " ");
  for (const m of texto.matchAll(/\b([XYZ]?\d{7,8})[- ]?([A-Z])\b/gi)) {
    const doc = (m[1].length === 7 && !/^[XYZ]/i.test(m[1]) ? "0" + m[1] : m[1]) + m[2];
    if (doc.length === 9 && letraBuena(doc)) res.push({ tipo: "DNI o NIE", valor: m[0] });
  }
  for (const m of texto.matchAll(/\b[A-Z]{2}\d{2}(?:[ ]?\d{4}){4,7}\b/g)) res.push({ tipo: "cuenta bancaria (IBAN)", valor: m[0] });
  for (const m of texto.matchAll(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g)) res.push({ tipo: "correo", valor: m[0] });
  // teléfonos: 9 cifras que empiezan por 6, 7, 8 o 9 (España) o con prefijo internacional; con espacios o no
  const sinIban = texto.replace(/\b[A-Z]{2}\d{2}(?:[ ]?\d{4}){4,7}\b/g, " ");
  for (const m of sinIban.matchAll(/(?<![\w+])(?:\+\d{2,3}[ .]?)?(?:[6789]\d{2}[ .]?\d{3}[ .]?\d{3}|[6789]\d[ .]?\d{3}[ .]?\d{2}[ .]?\d{2}|\d(?:[ .]?\d{2}){4})(?![\w])/g)) {
    if (/^\d{4}$/.test(m[0])) continue;
    if (m[0].replace(/\D/g, "").length < 9) continue;
    res.push({ tipo: "teléfono", valor: m[0].trim() });
  }
  return res;
}

const CAMPO_DE_CONTACTO = /(correo|e-?mail|courriel|tel[eé]f|phone|m[oó]vil|whatsapp|\bnif\b|\bdni\b|\bcif\b|contact|联系)/i;

const soloCifras = (t: string) => t.replace(/[^\dA-Za-z@.]/g, "").toLowerCase();

/** Avisos de los datos personales nuevos en los textos que ha cambiado el cliente. */
export function avisosDePersonales(cambios: { etiqueta: string; despues: any }[], webPublicada: string): Aviso[] {
  const ya = soloCifras(webPublicada);
  const avisos: Aviso[] = [];
  for (const c of cambios) {
    // una lista de textos (los párrafos) llega entera
    const texto = [c.despues].flat().filter((t) => typeof t === "string").join("\n");
    if (!texto) continue;
    // campos hechos para publicar un contacto: ahí el dato es a propósito (medido: eran las 11 falsas
    // alarmas en el contenido de las 4 webs de prueba)
    if (CAMPO_DE_CONTACTO.test(c.etiqueta)) continue;
    const nuevos = datosPersonales(texto).filter((d) => !ya.includes(soloCifras(d.valor)));
    if (!nuevos.length) continue;
    avisos.push({
      grave: false,
      donde: c.etiqueta,
      que: `parece que lleva datos personales: ${nuevos.map((d) => `${d.tipo} «${d.valor}»`).join(", ")}`,
      hacer: "si son de otra persona, quítalos antes de publicar (protección de datos); si son tuyos y quieres que salgan, no hace falta nada",
    });
  }
  return avisos;
}
