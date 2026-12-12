// Averigua cómo se genera una web a partir de sus archivos (lo usa «npm run preparar»).
// Hay cuatro tipos:
//   - con «npm run build» (Astro, Eleventy…): se usa eso, con sus comprobaciones propias delante;
//   - con Jekyll (tiene _config.yml): lo que GitHub Pages hace solo al subir cambios; sale en _site;
//   - con un programa de Python (como Víctor, build/build.py): se usa ese programa;
//   - de HTML ya hecho (como Tierra Llana): el panel guarda datos (JSON…) y la página los lee al abrirse.
//     No hay nada que generar: se prueba la carpeta tal cual («construir» vacío).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export interface ComoSeGenera {
  construir: string; // «» = no se genera
  salida?: string; // solo se sabe de antemano si no se genera («.»)
  nota: string;
}

export function comoSeGenera(copia: string): ComoSeGenera {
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
  if (existsSync(join(copia, "index.html")))
    return {
      construir: "",
      salida: ".",
      nota: "La web no se genera: es HTML ya hecho que lee lo del panel al abrirse. Se prueba la carpeta tal cual, en el navegador.",
    };
  throw new Error(
    "No sé cómo se genera esta web: no tiene «npm run build», ni un build.py, ni un index.html en la carpeta principal.\n" +
      "Qué hacer: si la web se genera con otra orden, escríbela a mano en un archivo webs/<nombre>.json " +
      "(copia webs/victorcorts-actual-d2e78eb.json y cambia «construir» y «salida»). Si la web está en una subcarpeta, prepara esa subcarpeta.",
  );
}
