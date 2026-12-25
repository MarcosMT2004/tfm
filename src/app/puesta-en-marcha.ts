// Los pasos para poner el Guardián en una web, de «la he añadido» a «el cliente ya guarda y se revisa».
// 23-12: al hacerlo desde cero con una web inventada, la app no decía qué tocaba después de cada paso y dos
// cosas había que adivinarlas (la rama principal y qué escribir en cada dato del correo). Ahora es una lista que
// se marca sola con lo que se lee de GitHub. Aquí solo se decide el estado de cada paso; se dibuja en paginas/guardian.ts.

import { enlacePropuesta } from "./vista.js";

/** El panel del cliente (Pages CMS), abierto en la rama que mira el Guardián. */
export const panelDe = (repo: string) => `https://app.pagescms.org/github/${repo}/contenido`;

export interface DatosPuesta {
  id: string;
  repo: string; // dueño/nombre
  revisada: boolean; // el Cliente Torpe ya la ha probado
  fallos?: number;
  reglas: number;
  sinPoner?: number; // reglas que faltan en el panel de GitHub (undefined: no se ha podido leer)
  propuestaReglas?: string; // la pull request abierta, si la hay
  instalado: boolean;
  propuestaGuardian?: string;
  ramaContenido?: boolean;
  ramaPublicado?: boolean; // tiene «Publicar lo revisado»
  ramaPrincipal: string;
  correo?: "sale" | "falla" | "sin-poner"; // undefined: todavía no se ha frenado nada y no se sabe
  alDia?: boolean; // ¿lleva la versión de hoy del Guardián?
  cambios: number; // cambios guardados desde el panel y ya revisados
}

export interface PasoPuesta {
  id: "revisar" | "reglas" | "guardian" | "rama" | "correo" | "prueba";
  titulo: string;
  estado: "hecho" | "ahora" | "luego" | "opcional";
  texto: string;
  boton?: { texto: string; url: string; enviar?: boolean }; // `enviar`: es un botón de la app (POST), no un enlace
}

const ACEPTAR = "Ya está preparada. Mira qué cambia y acéptala; al volver a esta página, el paso se marca solo.";

/** Cómo se cambia la rama principal, con lo que se ve en GitHub (visto el 23-12-2026): al lado de las flechas hay un lápiz que la renombra. */
export const cambiarRama = (rama: string) =>
  `En los ajustes de GitHub, en «Default branch», pulsa las dos flechas que hay a la derecha de «${rama}» (el lápiz no). Elige «contenido», pulsa «Update» y confirma con el botón rojo`;

/** Los datos del correo, con lo que va en cada uno. Son los «secretos» que usa plantillas/guardian.yml. Con Gmail bastan tres. */
export const DATOS_CORREO: [nombre: string, que: string][] = [
  ["CORREO_USUARIO", "Tu dirección de Gmail. Desde ella sale el correo, y a ella te llega copia"],
  ["CORREO_CLAVE", "Una «contraseña de aplicación» de Gmail, no la de siempre"],
  ["CORREO_CLIENTE", "La dirección del cliente"],
];
/** Los que casi nadie necesita: sin ellos se usa Gmail, y la copia va a la dirección que envía. */
export const DATOS_CORREO_OTROS: typeof DATOS_CORREO = [
  ["CORREO_SERVIDOR", "Si no usas Gmail: el servidor que manda tu correo («SMTP»). Te lo dice quien te da el correo"],
  ["CORREO_COPIA", "Si quieres la copia y las respuestas del cliente en otra dirección"],
];

/** Lo que hay que cambiar en el alojamiento para que no salga nada sin revisar (plantillas/publicado.yml). */
export const RAMA_PUBLICADO = "Después, en tu alojamiento (Cloudflare, Netlify…), cambia la rama de producción a «publicado»: ahí solo llega lo que ya está revisado.";

export function pasosPuesta(d: DatosPuesta): PasoPuesta[] {
  const github = `https://github.com/${d.repo}`;
  const ramaBien = d.ramaPrincipal === "contenido";
  const reglasPuestas = !d.reglas || (d.sinPoner !== undefined && d.sinPoner < d.reglas);
  const pasos: (Omit<PasoPuesta, "estado"> & { hecho: boolean })[] = [
    {
      id: "revisar",
      titulo: "Probar qué puede romper el cliente",
      hecho: d.revisada,
      texto: d.revisada ? `Hecho en una copia de la web${d.fallos === undefined ? "" : `: ${d.fallos} formas de romperla`}.` : "La web se añadió sin pruebas. Vuelve a añadirla con «Revisión completa» para saber qué reglas le hacen falta.",
      boton: d.revisada ? { texto: "Ver los fallos", url: `/web/${d.id}/informe` } : { texto: "Añadirla otra vez", url: "/anadir" },
    },
    {
      id: "reglas",
      titulo: "Poner las reglas en su panel",
      hecho: d.revisada && reglasPuestas,
      texto: d.propuestaReglas ? ACEPTAR : `Con ellas, el panel no deja guardar los errores más típicos. Elige las que quieras.${d.instalado ? "" : " El Guardián va en la misma propuesta y lo aceptas todo de una vez."}`,
      boton: d.propuestaReglas ? { texto: "Ver y aceptar", url: enlacePropuesta(d.id, d.propuestaReglas) } : { texto: "Elegir las reglas", url: `/web/${d.id}/reglas` },
    },
    {
      id: "guardian",
      titulo: "Poner el Guardián",
      hecho: d.instalado,
      texto: d.propuestaGuardian ? ACEPTAR : "La app lo prepara todo y tú lo aceptas. Lo que se ve en la web no cambia: se añaden el Guardián y dos botones en el panel del cliente (deshacer y volver a revisar).",
      boton: d.propuestaGuardian ? { texto: "Ver y aceptar", url: enlacePropuesta(d.id, d.propuestaGuardian) } : { texto: "Preparar la propuesta", url: `/web/${d.id}/guardian`, enviar: true },
    },
    {
      id: "rama",
      titulo: "Que el panel guarde donde mira el Guardián",
      hecho: d.instalado && ramaBien,
      texto:
        d.instalado && d.ramaContenido === false
          ? "El Guardián está creando la rama «contenido» en GitHub. Tarda un minuto; vuelve a abrir esta página. Si no sale, mira en «Actions» si se ha parado."
          : `${cambiarRama(d.ramaPrincipal)}. Sin esto, lo que guarde el cliente se publica sin revisar.${d.ramaPublicado ? ` ${RAMA_PUBLICADO}` : ""}`,
      boton: d.instalado && d.ramaContenido === false ? { texto: "Ver «Actions» en GitHub", url: `${github}/actions` } : { texto: "Abrir los ajustes de GitHub", url: `${github}/settings` },
    },
    {
      id: "prueba",
      titulo: "Probarlo tú en el panel",
      hecho: d.cambios > 0 && ramaBien,
      texto: "Entra en el panel, cambia una frase, pulsa «Save» (guardar) y mira en «Historial» que se publica (un minuto o dos). Para ver uno frenado, borra en «Medios» una foto que se use: no se publica. Luego pulsa «Deshacer mi último cambio» en el mismo panel.",
      boton: { texto: "Abrir el panel", url: panelDe(d.repo) },
    },
    {
      id: "correo",
      titulo: "Que al cliente le llegue un correo si algo no se publica",
      hecho: d.correo === "sale",
      texto:
        d.correo === "falla"
          ? "El último correo no salió. Casi siempre es la clave: revisa estos datos en GitHub y vuelve a probar."
          : (d.alDia === false ? "Antes, actualiza el Guardián de esta web (el botón está debajo de los pasos): con el que lleva ahora, tres datos pueden no bastar y el correo no saldría. " : "") +
            "Son tres datos que se guardan en GitHub, cifrados. Por cada uno: copia el nombre y pégalo en «Name», escribe lo tuyo en «Secret» y pulsa «Add secret». Se marca como hecho cuando salga el primer correo. Después, invita al cliente en el panel: «Colaboradores» › «Invitar colaborador».",
      boton: { texto: "Añadir un dato en GitHub", url: `${github}/settings/secrets/actions/new` },
    },
  ];
  // toca el primero que falta; las reglas se pueden dejar para luego si el Guardián ya está puesto o propuesto (con ellas o sin ellas)
  const opcional = (p: (typeof pasos)[number]) => (d.instalado || !!d.propuestaGuardian) && (p.id === "reglas" || p.id === "revisar");
  const ahora = pasos.find((p) => !p.hecho && !opcional(p));
  return pasos.map(({ hecho, ...p }) => ({ ...p, estado: hecho ? "hecho" : p.id === ahora?.id ? "ahora" : opcional({ ...p, hecho }) ? "opcional" : "luego" }));
}
