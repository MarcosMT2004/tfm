// Ronda 5, mejora 7: cuando una ejecución del Guardián falla, decir qué paso falló y qué hacer,
// en vez de un «Error del Guardián» sin más. Los nombres de los pasos son los de plantillas/guardian.yml.
export interface ErrorExplicado {
  que: string;
  hacer: string;
  frenado?: boolean; // el paso que «falla» es el que marca un cambio frenado: no es un error
}

const PASOS: [RegExp, Omit<ErrorExplicado, "frenado">][] = [
  [/^Pasar main a contenido/, { que: "No se pudo poner al día la rama «contenido» con tus cambios de main (seguramente los dos tocasteis lo mismo)", hacer: "Junta main en contenido a mano en GitHub (o pide ayuda) y vuelve a lanzarlo" }],
  [/^Esperar/, { que: "Falló la espera antes de revisar (un fallo pasajero de GitHub)", hacer: "Vuelve a lanzarlo desde GitHub" }],
  [/^(Versión|Herramienta|¿Herramienta)/, { que: "No se pudo preparar la revisión: falta la copia de la herramienta o una versión de la web", hacer: "Propón la actualización del Guardián desde la ficha de la web" }],
  [/^Instalar/, { que: "No se pudieron instalar las herramientas para revisar (suele ser un fallo pasajero de internet en GitHub)", hacer: "Vuelve a lanzarlo desde GitHub; si se repite, mira el registro" }],
  [/^Guardián$/, { que: "El Guardián se paró a mitad de la revisión (no llegó a decir si el cambio rompe algo)", hacer: "Mira el registro en GitHub; el cambio no se ha publicado" }],
  [/^Publicar/, { que: "El cambio pasó la revisión, pero no se pudo publicar (pasarlo a main)", hacer: "Mira el registro en GitHub; puede que main haya cambiado mientras tanto" }],
  [/^Correo/, { que: "El cambio se revisó, pero no se pudo mandar el correo al cliente", hacer: "Revisa en GitHub los datos del correo: casi siempre es la contraseña de aplicación (CORREO_CLAVE)" }],
];

export function explicarError(pasosFallidos: string[], conclusion: string): ErrorExplicado {
  if (pasosFallidos.some((p) => p.startsWith("Marcar como fallido"))) return { que: "El Guardián frenó el cambio", hacer: "Mira el aviso", frenado: true };
  if (conclusion === "timed_out" || conclusion === "cancelled")
    return { que: "La revisión tardó demasiado y se paró (hay un límite para no gastar los minutos de GitHub)", hacer: "Vuelve a lanzarlo; si se repite, mira el registro" };
  for (const p of pasosFallidos) for (const [re, e] of PASOS) if (re.test(p)) return e;
  return { que: pasosFallidos.length ? `Falló el paso «${pasosFallidos[0]}»` : "La ejecución falló sin decir en qué paso", hacer: "Mira el registro en GitHub" };
}
