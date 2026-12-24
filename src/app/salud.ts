// Informe del mes, parte de «salud de la web» (idea 5 de la segunda ronda, lo que faltaba): enlaces a otras
// webs que ya no funcionan, y cuándo caducan el certificado (el candado del navegador) y el dominio. Son las
// cosas que rompen una web sin que el cliente toque nada. Solo lee: pide las páginas y no cambia nada.
import { connect } from "node:tls";

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const fechaLarga = (d: Date) => `${d.getUTCDate()} de ${MESES[d.getUTCMonth()]} de ${d.getUTCFullYear()}`;
const DIA = 86_400_000;
const cuantosDias = (n: number) => `${n} ${n === 1 ? "día" : "días"}`;

/** «caduca en 5 días», «caduca hoy» o «caducó hace 1 día». */
export const cuandoCaduca = (dias: number) => (dias < 0 ? `caducó hace ${cuantosDias(-dias)}` : dias === 0 ? "caduca hoy" : `caduca en ${cuantosDias(dias)}`);
/** «bar.es» y «www.bar.es» son la misma web. */
export const mismoSitio = (a: string, b: string) => a.replace(/^www\./, "") === b.replace(/^www\./, "");

/** Los enlaces de una página que van a otras webs (http/https y otro dominio), sin repetir. */
export function enlacesDeFuera(html: string, base: string): string[] {
  const propio = new URL(base).hostname;
  const salida = new Set<string>();
  for (const m of html.matchAll(/href\s*=\s*["']([^"']+)["']/gi)) {
    try {
      const u = new URL(m[1].replace(/&amp;/g, "&"), base);
      if (/^https?:$/.test(u.protocol) && !mismoSitio(u.hostname, propio)) salida.add(u.href);
    } catch {
      // dirección mal escrita: no se puede comprobar
    }
  }
  return [...salida];
}

/** Las redes sociales contestan con estos códigos a un programa aunque el enlace esté bien: no se puede decir que esté roto. */
export const noDejaMirar = (r: { porque: string }) => /da error (401|403|429|999)\b/.test(r.porque);

/** Pide cada enlace (primero solo la cabecera; si el servidor no la acepta, la página) y dice cuáles fallan. */
export async function comprobarEnlaces(urls: string[], segundos = 10): Promise<{ url: string; porque: string }[]> {
  const pedir = (url: string, method: string) => fetch(url, { method, redirect: "follow", signal: AbortSignal.timeout(segundos * 1000) });
  const resultados = await Promise.all(
    urls.map(async (url) => {
      try {
        let r = await pedir(url, "HEAD");
        if (r.status === 405 || r.status === 403) r = await pedir(url, "GET"); // hay servidores que no aceptan HEAD
        return r.status >= 400 ? { url, porque: `da error ${r.status}` } : undefined;
      } catch {
        return { url, porque: "no responde" };
      }
    }),
  );
  return resultados.filter((x): x is { url: string; porque: string } => !!x);
}

/** Fecha en que caduca el certificado de una web (el candado). Pregunta al propio servidor. */
export function caducidadCertificado(host: string, segundos = 10): Promise<Date | undefined> {
  return new Promise((ok) => {
    const s = connect({ host, port: 443, servername: host, timeout: segundos * 1000 }, () => {
      const c = s.getPeerCertificate();
      s.end();
      ok(c?.valid_to ? new Date(c.valid_to) : undefined);
    });
    s.on("error", () => ok(undefined));
    s.on("timeout", () => (s.destroy(), ok(undefined)));
  });
}

/** Caducidad del dominio en una respuesta RDAP (el registro público de dominios, en JSON). */
export function fechaDeRdap(rdap: any): Date | undefined {
  const e = (rdap?.events ?? []).find((x: any) => x.eventAction === "expiration");
  return e?.eventDate ? new Date(e.eventDate) : undefined;
}

/** Lo que se registra: «www.bar.com» → «bar.com». En «bar.com.es» o «bar.co.uk» la terminación son dos partes. */
export function dominioDe(host: string): string {
  const partes = host.split(".");
  const doble = partes.length > 2 && /^(com|org|nom|gob|edu|net|co|gov|ac)$/.test(partes.at(-2)!) && partes.at(-1)!.length === 2;
  return partes.slice(doble ? -3 : -2).join(".");
}

/** Pregunta la caducidad del dominio a rdap.org. Muchos dominios de país (.es) no la dan: entonces, nada. */
export async function caducidadDominio(host: string): Promise<Date | undefined> {
  try {
    const r = await fetch(`https://rdap.org/domain/${dominioDe(host)}`, { signal: AbortSignal.timeout(10_000) });
    return r.ok ? fechaDeRdap(await r.json()) : undefined;
  } catch {
    return undefined;
  }
}

/** El trozo del informe del mes con la salud de la web, en palabras normales. */
export function seccionSalud(o: { hoy: Date; certificado?: Date; dominio?: Date; rotos: { url: string; porque: string }[]; mirados: number }): string {
  const l = ["## Salud de la web", ""];
  const caduca = (que: string, d: Date | undefined, siNo: string) => {
    if (!d) return;
    const dias = Math.round((d.getTime() - o.hoy.getTime()) / DIA);
    if (dias < 30) l.push(`- ⚠️ El ${que} ${cuandoCaduca(dias)} (${fechaLarga(d)}). Quien te lleva la web lo renueva; si no, ${siNo}.`);
    else l.push(`- El ${que} está al día (caduca el ${fechaLarga(d)}).`);
  };
  caduca("candado (certificado de seguridad)", o.certificado, "el navegador dirá que la web no es segura");
  caduca("dominio (la dirección de la web)", o.dominio, "la web dejará de verse");
  if (!o.mirados) l.push("- No hay enlaces a otras webs que mirar.");
  else if (!o.rotos.length) l.push(o.mirados === 1 ? "- El enlace a otra web funciona." : `- Los ${o.mirados} enlaces a otras webs funcionan.`);
  else {
    l.push(o.mirados === 1 ? "- ⚠️ El único enlace a otra web ya no funciona:" : `- ⚠️ ${o.rotos.length} de ${o.mirados} enlaces a otras webs ya no ${o.rotos.length === 1 ? "funciona" : "funcionan"}:`);
    for (const r of o.rotos) l.push(`  - ${r.url} (${r.porque})`);
  }
  l.push("");
  return l.join("\n");
}

/** La salud de una web publicada para el informe del mes (Markdown), o nada si no se puede mirar. */
export async function saludDeLaWeb(direccion?: string): Promise<string> {
  if (!direccion) return "";
  try {
    const portada = await (await fetch(direccion, { signal: AbortSignal.timeout(10_000) })).text();
    const enlaces = enlacesDeFuera(portada, direccion).slice(0, 40);
    const host = new URL(direccion).hostname;
    const [rotos, certificado, dominio] = await Promise.all([comprobarEnlaces(enlaces), caducidadCertificado(host), caducidadDominio(host)]);
    return "\n" + seccionSalud({ hoy: new Date(), certificado, dominio, rotos: rotos.filter((r) => !noDejaMirar(r)), mirados: enlaces.length });
  } catch {
    return "";
  }
}
