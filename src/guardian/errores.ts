// Traduce a palabras normales los errores más comunes al generar una web. Sale del estudio de cambios
// reales de clientes (ampliación 1, parte 2): en 8 de 18 cambios que rompieron webs de verdad, el
// Guardián los frenaba pero solo sabía decir «con este cambio la web no se puede generar».
// Si no reconoce el error, no se inventa nada (devuelve undefined) y se queda el aviso general.

export interface Explicacion {
  que: string;
  hacer: string;
}

/** Nombre del archivo al final de una ruta o dirección («…/fotos/foto-1.jpg» → «foto-1.jpg»). */
const nombre = (ruta: string) => ruta.split(/[\\/]/).pop() ?? ruta;

const REGLAS: { re: RegExp; explicar: (m: RegExpMatchArray) => Explicacion }[] = [
  {
    // Jekyll: al guardar, el panel quita las comillas de una fecha; esa pasa a ser una fecha y las demás siguen
    // siendo texto, y al ordenarlas juntas la web se para (web nueva del 22-12). El cliente no puede evitarlo.
    re: /comparison of \w+ with \w+ failed/i,
    explicar: () => ({
      que: "la web no consigue ordenar sus entradas, porque el panel guarda las fechas de otra forma que las que ya había",
      hacer: "no es culpa tuya: avisa a quien te lleva la web, que tiene que poner todas las fechas igual (sin comillas) antes de usar el panel",
    }),
  },
  {
    // Jekyll/Liquid: un trozo de código de la web ({% … %}) que estaba dentro del texto y el editor ha cambiado
    re: /(?:Liquid syntax error:|Liquid Exception:(?=[^\n]*(?:syntax|unknown tag|include|closed|terminated)))[^\n]*?(?:invalid characters or sequences: (\S+))?(?: Valid syntax|\n|$)/i,
    explicar: (m) => ({
      que: `el texto lleva un trozo de código de la web ({% … %}) y se ha estropeado al editarlo${m[1] ? ` (ahora pone ${m[1]})` : ""}`,
      hacer: "deja ese trozo exactamente como estaba; si el editor lo convierte en enlace, avisa a quien te lleva la web",
    }),
  },
  {
    // Astro: una foto que no existe (borrada, mal escrita o una dirección pegada a mano)
    re: /Could not find requested image `([^`]+)`/i,
    explicar: (m) => ({ que: `la web no encuentra la foto «${nombre(m[1])}»`, hacer: "elígela desde el panel con el botón de fotos, sin pegar la dirección; si la has borrado, vuelve a subirla" }),
  },
  {
    // Un nombre escrito a mano que tiene que coincidir con otra entrada (un autor, una categoría)
    re: /(?:Entry \w+ → (.+?) was not found|not found for slug: "([^"]+)")/i,
    explicar: (m) => ({ que: `«${m[1] ?? m[2]}» no existe en la web: tiene que ser uno de los que ya hay`, hacer: "escríbelo igual que uno de los que ya hay (mayúsculas y guiones incluidos) o pide a quien te lleva la web que lo añada" }),
  },
  {
    // La página usa un dato que no está (la entrada nueva no lo tiene): JavaScript lo dice así
    re: /Cannot read propert(?:y|ies) of (?:undefined|null)/i,
    explicar: () => ({ que: "falta un dato que la página necesita en lo que has añadido o cambiado", hacer: "rellena todos los campos de lo nuevo (sobre todo teléfonos, enlaces y fotos) y guarda otra vez" }),
  },
  {
    // La web tiene su propia revisión de datos y avisa con sus palabras: «rizada.json: missing photo»
    // (a veces con lo que pone delante el lenguaje: «ValueError: primer-articulo.json: …» en Python)
    re: /^(?:\w*Error: )?([\w.\/-]+\.(?:json|md|ya?ml|toml): [^\n]+)(?:\n(?:\w*Error: )?([\w.\/-]+\.(?:json|md|ya?ml|toml): [^\n]+))?/m,
    explicar: (m) => ({ que: `la web revisa sus datos y dice: «${[m[1], m[2]].filter(Boolean).join("; ")}»`, hacer: "revisa ese dato en el panel; si no se entiende, avisa a quien te lleva la web" }),
  },
];

export function explicarError(log: string): Explicacion | undefined {
  const limpio = log.replace(/\x1b\[[0-9;]*m/g, "");
  for (const { re, explicar } of REGLAS) {
    const m = limpio.match(re);
    if (m) return explicar(m);
  }
  return undefined;
}
