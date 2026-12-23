// Ronda 12: hay huecos que recortan cualquier foto (una portada ancha y baja). Si la foto que había ya se
// recortaba igual, avisar de la nueva es una falsa alarma: así es el diseño de la web.
const deQue = (detalle: string) => ({ foto: detalle.split(" · ")[0].split("/").pop()!, pct: Number(detalle.match(/(\d+) %/)?.[1] ?? 0) });

export function sinRecorteDeAntes<P extends { tipo: string; detalle: string }>(problemas: P[], base: { tipo: string; detalle: string }[], cambios: { antes?: any; despues?: any }[]): P[] {
  const recortes = base.filter((b) => b.tipo === "foto-recortada").map((b) => deQue(b.detalle));
  const nombre = (v: any) => (typeof v === "string" ? v.split("/").pop()! : "");
  // la web puede rehacer la foto con otro nombre: «portada.jpg» → «portada.C3xA91_Z2k.webp» o «portada-640w.jpeg»
  const esDe = (foto: string, original: string) => foto === original || (/\.\w+$/.test(original) && new RegExp(`^${original.replace(/\.\w+$/, "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[.\\-_]`).test(foto));
  return problemas.filter((p) => {
    if (p.tipo !== "foto-recortada") return true;
    const { foto, pct } = deQue(p.detalle);
    const vieja = nombre(cambios.find((c) => nombre(c.despues) && esDe(foto, nombre(c.despues)))?.antes);
    // 5 puntos de margen: dos fotos «iguales» casi nunca miden exactamente lo mismo
    return !recortes.some((r) => vieja && esDe(r.foto, vieja) && pct <= r.pct + 5);
  });
}
