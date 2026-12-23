// Ronda 12: hay huecos que recortan cualquier foto (una portada ancha y baja). Si la foto que había ya se
// recortaba igual, avisar de la nueva es una falsa alarma: así es el diseño de la web.
const limpio = (nombre: string) => { try { return decodeURIComponent(nombre); } catch { return nombre; } }; // «mi%20foto.jpg» → «mi foto.jpg»
const deQue = (detalle: string) => ({ foto: limpio(detalle.split(" · ")[0].split("/").pop()!), pct: Number(detalle.match(/(\d+) %/)?.[1] ?? 0) });

export function sinRecorteDeAntes<P extends { tipo: string; detalle: string }>(problemas: P[], base: { tipo: string; detalle: string }[], cambios: { antes?: any; despues?: any }[]): P[] {
  const recortes = base.filter((b) => b.tipo === "foto-recortada").map((b) => deQue(b.detalle));
  const nombre = (v: any) => (typeof v === "string" ? limpio(v.split("/").pop()!) : "");
  // todas las fotos que hay en lo que ha escrito el cliente (un campo, una lista o dentro de un texto)
  const puestas = cambios.flatMap((c) => (JSON.stringify(c.despues ?? "").match(/[^/"'()\\]+\.(?:jpe?g|png|webp|avif|gif|svg)/gi) ?? []).map(limpio));
  // la web puede rehacer la foto con otro nombre: «portada.jpg» → «portada.C3xA91_Z2k.webp» o «portada-640w.jpeg»
  const esDe = (foto: string, original: string) => foto === original || (/\.\w+$/.test(original) && new RegExp(`^${original.replace(/\.\w+$/, "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[.\\-_]`).test(foto));
  return problemas.filter((p) => {
    if (p.tipo !== "foto-recortada") return true;
    const { foto, pct } = deQue(p.detalle);
    if (cambios.length && !puestas.some((x) => esDe(foto, x))) return false; // no es suya: p. ej. un carrusel que cambia solo
    const vieja = nombre(cambios.find((c) => nombre(c.despues) && esDe(foto, nombre(c.despues)))?.antes);
    // 5 puntos de margen: dos fotos «iguales» casi nunca miden exactamente lo mismo
    return !recortes.some((r) => vieja && esDe(r.foto, vieja) && pct <= r.pct + 5);
  });
}
