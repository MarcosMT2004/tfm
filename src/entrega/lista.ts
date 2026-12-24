// Ronda 9, función 3: lo que hay que mirar antes de entregar una web. Lo que se puede comprobar se comprueba
// solo (con el examen de la web y lo que dice GitHub); lo que solo sabe Marcos queda para marcarlo a mano.
import type { Examen, Visita } from "../examen/puntuar.js";

export interface Punto {
  id: string;
  estado: "mal" | "tuya" | "bien";
  que: string;
  hacer?: string;
  enlace?: string;
}

/** Lo que ningún programa puede saber. Son los olvidos típicos al entregar (ver Ideas ronda 9 en el Obsidian). */
export const A_MANO: { id: string; que: string; hacer: string }[] = [
  { id: "formulario", que: "El formulario llega al correo del cliente", hacer: "Manda tú un mensaje de prueba y pregúntale si le ha llegado (mira también en «no deseado»)" },
  { id: "dominio", que: "El dominio está a nombre del cliente", hacer: "Que entre en la empresa donde se compró y vea su nombre, con la renovación automática puesta" },
  { id: "panel", que: "El cliente ha cambiado algo delante de ti", hacer: "Que entre en su panel desde su ordenador o su móvil, cambie una frase y la vea publicada" },
  { id: "correo", que: "Al cliente le llega un correo si se frena un cambio", hacer: "En la pestaña «Guardián» de su web están los datos que hay que poner. Pruébalo con un cambio que no valga" },
  { id: "visto-bueno", que: "Te ha dado el visto bueno por escrito", hacer: "Un correo suyo que diga que está conforme evita discusiones después" },
];

const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export function listaDeEntrega(o: {
  repo: { guardianInstalado: boolean; ramaContenido: boolean; ramaPrincipal: string } | undefined;
  alDia: boolean | undefined;
  /** Con lo que vio la visita, si se guardó. */
  examen: (Examen & { visita?: Pick<Visita, "paginas"> }) | undefined;
  /** Lo que hay en la web y no cabe en su propio panel (limites-panel.ts). */
  noCaben?: string[];
  hechas: string[];
  /** Si salió el correo del último cambio frenado. Sin ninguno frenado todavía, no se sabe. */
  correo?: "sale" | "falla" | "sin-poner";
  instalar?: string;
}): Punto[] {
  const l: Punto[] = [];
  const poner = (id: string, bien: boolean, siBien: string, siMal: string, hacer: string, enlace?: string) => l.push(bien ? { id, estado: "bien", que: siBien } : { id, estado: "mal", que: siMal, hacer, enlace });
  poner("guardian", !!o.repo?.guardianInstalado, "El Guardián revisa cada cambio", "La web no tiene el Guardián", "Instálalo antes de dar el panel al cliente", o.instalar);
  if (o.repo?.guardianInstalado) {
    // Pages CMS abre la rama principal del repositorio: si es «main», lo que guarde el cliente se publica sin revisar
    poner("rama", o.repo.ramaContenido && o.repo.ramaPrincipal === "contenido", "El panel guarda donde lo revisa el Guardián", `El panel se abre en «${o.repo.ramaPrincipal}» y publica sin esperar al Guardián`, "En GitHub, Settings › General › Default branch: pon «contenido»");
    if (o.alDia !== undefined) poner("version", o.alDia, "El Guardián está al día", "El Guardián de la web es de una versión anterior", "Ponlo al día con «Actualizar el Guardián»", o.instalar);
  }
  const n = o.noCaben?.length ?? 0;
  // Pages CMS comprueba la pantalla entera al guardar: con una sola cosa que no quepa, no deja guardar nada
  if (o.noCaben) poner("panel-limites", !n, "Todo lo que hay en la web cabe en su panel", `Hay ${n === 1 ? "una cosa que no cabe" : `${n} cosas que no caben`} en su panel: el cliente no podría guardar`, `${o.noCaben.slice(0, 3).join(". ")}${n > 3 ? `. Y ${n - 3} más` : ""}`);
  if (!o.examen) l.push({ id: "examen", estado: "mal", que: "La web publicada no se ha mirado", hacer: "Prepara la entrega para examinarla" });
  else {
    // los detalles no paran una entrega: se ven en el examen
    for (const h of o.examen.hallazgos.filter((x) => x.peso !== "detalle")) l.push({ id: `e-${h.que}`, estado: "mal", que: mayuscula(h.que), hacer: mayuscula(h.arreglo) });
    for (const b of o.examen.bien) l.push({ id: `b-${b}`, estado: "bien", que: b });
  }
  if (o.correo) poner("correo-visto", o.correo === "sale", "Al cliente le llega un correo si se frena un cambio", "Al cliente no le llega ningún correo cuando se frena un cambio", "Son tres datos. La app te dice cuáles y dónde van", o.instalar && `${o.instalar}#correo`);
  const sinFormulario = !!o.examen?.visita && !o.examen.visita.paginas.some((p) => p.formularios);
  for (const p of A_MANO.filter((x) => !(x.id === "formulario" && sinFormulario) && !(x.id === "correo" && o.correo))) l.push(o.hechas.includes(p.id) ? { id: p.id, estado: "bien", que: p.que } : { ...p, estado: "tuya" });
  const orden = { mal: 0, tuya: 1, bien: 2 };
  return l.sort((a, b) => orden[a.estado] - orden[b.estado]);
}
