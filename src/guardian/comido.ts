// Código pegado a medias que se traga el resto de la página (ronda 11; lo encontró la demostración de la app).
//
// Un «<!--» o un «<style>» sin cerrar no da ningún error: el navegador esconde todo lo que viene detrás. Al
// pegar un texto de Word puede colarse uno, y la web se queda sin carta, sin contacto y sin pie.
//
// La comprobación: si lo que ha escrito el cliente lleva código, los demás textos del panel que se veían en
// una página se tienen que seguir viendo. Solo se mira cuando hay código («<»): sin él, que una portada deje de
// enseñar algo suele ser normal (la que solo saca las tres últimas noticias, por ejemplo).
import { chromium, type Page } from "playwright";
import type { Aviso } from "./comprobaciones.js";
import { fragmento } from "./visible.js";

const LLEVA_CODIGO = /<[a-z!/]/i;
/** Un ejemplo de programación (```…``` o `…`) no esconde nada: publicar un artículo de informática frenaba (24-12). */
const fueraEjemplos = (t: string) => t.replace(/```[\s\S]*?```|`[^`\n]*`/g, " ");
const limpio = (t: string) => t.replace(/\s+/g, " ").toLowerCase();

/** Lo que quedaría en la página según el navegador, que es quien decide qué se come una etiqueta abierta. */
async function texto(p: Page, html: string): Promise<string> {
  await p.setContent(html, { waitUntil: "domcontentloaded" });
  return limpio(await p.evaluate("(() => { for (const x of document.querySelectorAll('script,style,textarea,noscript,template')) x.remove(); return document.body ? document.body.textContent : ''; })()"));
}

export async function avisosDeComido(e: {
  cambios: { etiqueta: string; antes: any; despues: any }[];
  textos: { valor: string }[]; // los del panel que NO han cambiado
  antes: Map<string, string>; // página → HTML publicado
  despues: Map<string, string>; // página → HTML con el cambio
}): Promise<Aviso[]> {
  const conCodigo = e.cambios.filter((c) => typeof c.despues === "string" && LLEVA_CODIGO.test(fueraEjemplos(c.despues)));
  const buscados = [...new Set(e.textos.map((t) => limpio(fragmento(t.valor))).filter((t) => t.length >= 6))];
  const distintas = [...e.despues].filter(([ruta, html]) => e.antes.has(ruta) && e.antes.get(ruta) !== html).slice(0, 20);
  if (!conCodigo.length || !buscados.length || !distintas.length) return [];
  const navegador = await chromium.launch();
  let peor = 0;
  try {
    // sin JavaScript y sin red: solo interesa cómo se lee el HTML
    const contexto = await navegador.newContext({ javaScriptEnabled: false });
    await contexto.route("**/*", (r) => r.abort());
    const p = await contexto.newPage();
    for (const [ruta, html] of distintas) {
      const antes = await texto(p, e.antes.get(ruta)!);
      const habia = buscados.filter((t) => antes.includes(t));
      const despues = await texto(p, html);
      peor = Math.max(peor, habia.filter((t) => !despues.includes(t)).length);
    }
  } finally {
    await navegador.close();
  }
  if (!peor) return [];
  return [
    {
      grave: true,
      donde: conCodigo[0].etiqueta,
      que: `lleva código pegado que esconde lo que viene detrás: ${peor === 1 ? "desaparece otro texto" : `desaparecen otros ${peor} textos`} de la página`,
      hacer: "borra ese texto y pégalo sin formato (Ctrl + Mayús + V), o quita los trozos que empiezan por «<»",
    },
  ];
}

/**
 * Lo contrario (ronda 12): la web está bien hecha y no ejecuta el código pegado, pero entonces sale escrito tal
 * cual en la página («<img src=x…») y el visitante lee un galimatías. No rompe nada,
 * pero nadie lo quiere así: frena (23-12). Lo que va `entre comillas de código` es un ejemplo de quien escribe de informática, y no cuenta.
 */
export function avisosDeCodigoALaVista(cambios: { etiqueta: string; antes: any; despues: any }[], textoDeLaWeb: string): Aviso[] {
  // algunas webs cambian «--» por un guion largo: «<!–»
  const guiones = (t: string) => t.replace(/[–—]|-+/g, "-").toLowerCase();
  const web = guiones(textoDeLaWeb);
  return cambios.flatMap((c) => {
    if (typeof c.despues !== "string") return [];
    const trozo = [...fueraEjemplos(c.despues).matchAll(/<(?:!--|\/?[a-z][a-z0-9]*\b)/gi)].map((m) => m[0]).find((t) => !String(c.antes ?? "").includes(t) && web.includes(guiones(t)));
    return trozo ? [{ grave: true, donde: c.etiqueta, que: `lleva código pegado que se va a leer tal cual en la web («${c.despues.slice(c.despues.indexOf(trozo)).slice(0, 25)}…»)`, hacer: "borra los trozos que empiezan por «<», o pega el texto sin formato (Ctrl + Mayús + V)" }] : [];
  });
}
