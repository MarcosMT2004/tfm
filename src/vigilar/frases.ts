// Mejora 7 de la ronda 6 (2026-12-16): frases que no pueden faltar.
//
// La vigilancia diaria miraba que la web «responde», pero una página de «cuenta suspendida» o de «dominio a
// la venta» también responde bien (código 200). Y si el teléfono o el botón de reservar desaparecen, tampoco
// saltaba nada. Aquí se mira lo que se lee: que la portada no sea una página del alojamiento y que sigan
// las frases que Marcos marque para cada web («frases» en vigilar.json y en .guardian.json).
import { textoVisible } from "./caducado.js";

// Páginas que pone el alojamiento cuando la web no está: cuenta suspendida, dominio caducado o a la venta,
// servidor recién instalado o carpeta sin web.
const DEL_ALOJAMIENTO = [
  /account (has been )?suspended/i,
  /cuenta (ha sido )?suspendida/i,
  /this domain (is|may be) for sale|buy this domain/i,
  /(este )?dominio (est[aá] )?a la venta/i,
  /domain (has )?expired|dominio (ha )?caducado/i,
  /welcome to nginx/i,
  /apache2? (ubuntu |debian )?default page|it works!/i,
  /<title>\s*index of \//i,
  /parked (free|domain)|domain parking/i,
  /site not found|no such app|there isn't a github pages site here/i,
];

/** Si la página es una del alojamiento (no la web), el trozo que lo delata. */
export function paginaDelAlojamiento(html: string): string | undefined {
  for (const p of DEL_ALOJAMIENTO) {
    const m = html.match(p);
    if (m) return m[0].replace(/<title>\s*/i, "").trim();
  }
  return undefined;
}

/** Sin tildes ni mayúsculas y con un solo espacio: «VÍCTOR  Corts» y «victor corts» son lo mismo. */
export const normalizar = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

/**
 * Las frases que no salen en ninguna de las páginas. Una frase que empieza por «tel:», «mailto:» o
 * «https://» se busca en los enlaces (el teléfono puede estar solo en el botón de llamar).
 */
export function frasesQueFaltan(paginasHtml: string[], frases: string[]): string[] {
  const texto = normalizar(paginasHtml.map(textoVisible).join(" "));
  const enlaces = normalizar(paginasHtml.flatMap((h) => [...h.matchAll(/\bhref\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1])).join(" "));
  return frases.filter((f) => {
    const n = normalizar(f);
    return /^(tel:|mailto:|https?:\/\/)/.test(n) ? !enlaces.includes(n) : !texto.includes(n);
  });
}

/** Para el Guardián: las frases que estaban en la web antes del cambio y con el cambio ya no salen. */
export function frasesPerdidas(textoAntes: string, textoDespues: string, frases: string[]): string[] {
  const [a, d] = [normalizar(textoAntes), normalizar(textoDespues)];
  return frases.filter((f) => a.includes(normalizar(f)) && !d.includes(normalizar(f)));
}
