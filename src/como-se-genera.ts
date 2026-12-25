// Averigua cómo se genera una web a partir de sus archivos (lo usa «npm run preparar»).
// Antes que nada manda la orden escrita a mano en «Añadir web» y, si la web ya trae el Guardián, su .guardian.json.
// Si no, hay seis tipos:
//   - con «npm run build» (Astro, Eleventy…): se usa eso, con sus comprobaciones propias delante;
//   - con Jekyll (tiene _config.yml): lo que GitHub Pages hace solo al subir cambios; sale en _site;
//   - con un programa de Python (como Víctor, build/build.py): se usa ese programa;
//   - con un programa suyo que solo se nombra en el flujo que la publica (.github/workflows): se usa ese;
//   - con un build.mjs o build.js suelto, sin package.json (como las que crea esta app): se usa con Node;
//   - de HTML ya hecho (como Tierra Llana): el panel guarda datos (JSON…) y la página los lee al abrirse.
//     No hay nada que generar: se prueba la carpeta tal cual («construir» vacío).
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import YAML from "yaml";

export interface ComoSeGenera {
  construir: string; // «» = no se genera
  salida?: string; // solo se sabe de antemano si no se genera («.»)
  nota: string;
}

/** Los programas de la web (node, python) que ejecuta su flujo de publicar, quitando los que solo revisan o prueban. */
function programasDelFlujo(copia: string): string[] {
  const dir = join(copia, ".github/workflows");
  if (!existsSync(dir)) return [];
  const ordenes: string[] = [];
  for (const f of readdirSync(dir).filter((x) => /\.ya?ml$/.test(x))) {
    const texto = readFileSync(join(dir, f), "utf-8");
    if (!/deploy-pages|upload-pages-artifact|gh-pages|wrangler|netlify|vercel/i.test(texto) || f.startsWith("guardian")) continue;
    for (const trabajo of Object.values<any>(YAML.parse(texto)?.jobs ?? {}))
      for (const paso of trabajo?.steps ?? [])
        for (const linea of String(paso?.run ?? "").split("\n")) {
          const m = linea.trim().match(/^(node|python3?)\s+([\w./-]+\.(?:m?js|cjs|py))$/);
          if (m && existsSync(join(copia, m[2])) && !/test|valid|check|comprob|lint|verif/i.test(m[2])) ordenes.push(`${m[1] === "node" ? "node" : "{python}"} ${m[2]}`);
        }
  }
  return [...new Set(ordenes)];
}

/** El flujo de la web que se lanza al subir a «main» (el que la publica). Los que pone el Guardián no cuentan, salvo «publicado.yml». */
export function flujoQuePublica(dir: string): string | undefined {
  if (!existsSync(dir)) return undefined;
  const nuestros = ["guardian.yml", "mi-cambio.yml", "deshacer.yml", "actualizaciones.yml", "informe-mes.yml"];
  return readdirSync(dir)
    .filter((f) => /\.ya?ml$/.test(f) && !nuestros.includes(f))
    .find((f) => {
      const ramas = YAML.parse(readFileSync(join(dir, f), "utf-8"))?.on?.push?.branches;
      return [ramas].flat().includes("main");
    });
}

export function comoSeGenera(copia: string, orden = ""): ComoSeGenera {
  if (orden) return { construir: orden, nota: `Se genera con la orden que has escrito: «${orden}».` };
  if (existsSync(join(copia, ".guardian.json"))) {
    let suya: unknown;
    try {
      suya = JSON.parse(readFileSync(join(copia, ".guardian.json"), "utf-8")).construir;
    } catch (e: any) {
      throw new Error(`El archivo .guardian.json de la web está mal escrito (${e.message}).\nQué hacer: corrígelo o bórralo, y vuelve a intentarlo.`);
    }
    if (typeof suya === "string") return { construir: suya, nota: suya ? `Se genera como dice su .guardian.json: «${suya.replaceAll("{python}", "python")}».` : "La web no se genera (lo dice su .guardian.json): se prueba la carpeta tal cual." };
  }
  const pkg = existsSync(join(copia, "package.json")) ? JSON.parse(readFileSync(join(copia, "package.json"), "utf-8")) : undefined;
  const scripts: Record<string, string> = pkg?.scripts ?? {};
  if (scripts.build) {
    // si la web tiene comprobaciones propias antes de generar, se usan también (como en su publicación)
    const previas = Object.keys(scripts).filter((s) => /^(check|validate|lint)[:-]?(content|data|contenido)/i.test(s));
    const construir = [...previas.map((s) => `npm run ${s}`), "npm run build"].join(" && ");
    return { construir, nota: previas.length ? `Antes de generar se pasan sus comprobaciones propias: ${previas.join(", ")}.` : "Se genera con «npm run build»." };
  }
  // Jekyll va antes que «HTML ya hecho»: su index.html lleva {{ … }} que hay que generar
  if (existsSync(join(copia, "_config.yml"))) {
    const gemfile = existsSync(join(copia, "Gemfile"));
    return {
      construir: gemfile ? "bundle exec jekyll build" : "jekyll build",
      salida: "_site",
      nota: `Se genera con Jekyll (como hace GitHub Pages)${gemfile ? ", con las versiones de su Gemfile" : ""}. Hace falta tener Jekyll instalado.`,
    };
  }
  const py = ["build/build.py", "build.py", "generar.py", "scripts/build.py"].find((f) => existsSync(join(copia, f)));
  if (py) return { construir: `{python} ${py}`, nota: `Se genera con el programa de Python «${py}».` };
  const suyos = programasDelFlujo(copia);
  if (suyos.length) return { construir: suyos.join(" && "), nota: `Se genera como lo hace su flujo de publicar: «${suyos.join(" && ").replaceAll("{python}", "python")}».` };
  if (existsSync(join(copia, "index.html")))
    return {
      construir: "",
      salida: ".",
      nota: "La web no se genera: es HTML ya hecho que lee lo del panel al abrirse. Se prueba la carpeta tal cual, en el navegador.",
    };
  const js = ["build.mjs", "build.js", "scripts/build.mjs", "scripts/build.js"].find((f) => existsSync(join(copia, f)));
  if (js) return { construir: `node ${js}`, nota: `Se genera con el programa «${js}».` };
  throw new Error(
    "No sé cómo se genera esta web: no tiene «npm run build», ni un build.py o build.mjs, ni un index.html en la carpeta principal.\n" +
      "Qué hacer: en «Añadir web», abre «Si la web es especial» y escribe la «Orden que genera la web» (por ejemplo, hugo). Si la web está dentro de una subcarpeta, añade esa subcarpeta en vez del repositorio.",
  );
}

/** Lo que se dice si la web no se genera. Primero, el final de lo que dijo ella (ahí está el error); al final, qué hacer, que es lo que enseña la app. */
export const errorAlGenerar = (orden: string, dicho: string) =>
  `${dicho.trim().slice(-2000)}\nLa web no se genera ni sin tocar nada («${orden}»).\nQué hacer: prueba esa orden en tu ordenador dentro de la web y arregla el error que salga antes de volver a intentarlo.`;
