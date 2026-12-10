// Los «cambios raros»: lo que un cliente torpe (o con prisa) puede hacer desde el panel.
// Cada cambio dice si es realista con Pages CMS (lo hemos visto pasar o el panel lo permite) o si es
// un caso extremo que conviene probar igualmente.
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Campo, Ruta, rutaTexto } from "./panel.js";
import { FOTOS_RARAS, FotoRara } from "./imagenes.js";

export interface Mutacion {
  id: string; // inicio.frase · larguisimo
  campo: string; // inicio.frase
  tipoCampo: string;
  cambio: string; // larguisimo
  explicacion: string; // en palabras normales
  realista: boolean;
  /** Aplica el cambio en la copia de trabajo. */
  aplicar(carpeta: string, fotosRaras: string, subidas: string): void;
}

const BORRAR = Symbol("borrar");

function cambiarJSON(carpeta: string, archivo: string, ruta: Ruta, nuevo: (actual: any) => any) {
  const ruta_ = join(carpeta, archivo);
  const datos = JSON.parse(readFileSync(ruta_, "utf-8"));
  let o = datos;
  for (const p of ruta.slice(0, -1)) {
    if (o[p] === undefined) return; // el campo no existe en los datos: no hay nada que cambiar
    o = o[p];
  }
  const ultimo = ruta[ruta.length - 1];
  const v = nuevo(o[ultimo]);
  if (v === BORRAR) {
    if (Array.isArray(o)) o.splice(Number(ultimo), 1);
    else delete o[ultimo];
  } else o[ultimo] = v;
  writeFileSync(ruta_, JSON.stringify(datos, null, 2));
}

const FRASE = "Exposición colectiva en la sala municipal de cultura con obras de gran formato ";
const TEXTOS: [string, string, boolean, (a: any) => any][] = [
  ["vaciar", "deja el campo vacío (Pages CMS lo borra del archivo)", true, () => BORRAR],
  ["nulo", "el panel lo guarda como «null»", true, () => null],
  ["numero", "escribe solo un número (2026) y se guarda como número", true, () => 2026],
  ["solo-espacios", "escribe solo espacios", true, () => "   "],
  ["larguisimo", "pega un texto de 400 letras", true, () => FRASE.repeat(5).trim()],
  ["palabra-sin-espacios", "pega un enlace largo sin espacios", true, () => "https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-certamen-provincial"],
  ["codigo-html", "pega texto con código HTML", false, () => '<img src=x onerror="alert(1)"><b>Título</b> & "comillas"'],
];

function mutacionesDe(c: Campo): Mutacion[] {
  const campo = rutaTexto(c);
  const d = c.def;
  const lista: [string, string, boolean, (carpeta: string, fotos: string, subidas: string) => void][] = [];
  const cambiar = (f: (a: any) => any) => (carpeta: string) => cambiarJSON(carpeta, c.archivo, c.ruta, f);

  if (d.type === "object" && d.list) {
    lista.push(["quitar-lista", "borra todos los elementos (Pages CMS quita la lista del archivo)", true, cambiar(() => BORRAR)]);
    lista.push(["lista-vacia", "deja la lista vacía", true, cambiar(() => [])]);
    lista.push(["entrada-vacia", "añade un elemento y lo guarda sin rellenar", true, cambiar((a) => [...(Array.isArray(a) ? a : []), {}])]);
    lista.push(["una-sola", "deja un único elemento", true, cambiar((a) => (Array.isArray(a) ? a.slice(0, 1) : a))]);
    lista.push(["sesenta", "repite elementos hasta tener 60", true, cambiar((a) => (Array.isArray(a) && a.length ? Array.from({ length: 60 }, (_, i) => a[i % a.length]) : a))]);
  } else if (d.type === "object") {
    lista.push(["vaciar", "deja todo el bloque vacío", true, cambiar(() => BORRAR)]);
  } else if (d.list) {
    // lista de textos o números (por ejemplo, páginas dobles del fotolibro)
    lista.push(["quitar-lista", "borra la lista", true, cambiar(() => BORRAR)]);
    lista.push(["valor-raro", "escribe algo que no toca («tres»)", true, cambiar(() => ["tres"])]);
  } else if (d.type === "image") {
    lista.push(["vaciar", "quita la foto (Pages CMS borra el campo)", true, cambiar(() => BORRAR)]);
    lista.push(["foto-borrada", "la foto se ha borrado del panel pero sigue puesta", true, cambiar(() => "/img/subidas/foto-que-ya-no-existe.jpg")]);
    for (const nombre of Object.keys(FOTOS_RARAS) as FotoRara[]) {
      lista.push([`sube-${nombre.replace(/\..*/, "")}`, `sube ${FOTOS_RARAS[nombre]}`, nombre !== "gigante.png", (carpeta, fotos, subidas) => {
        const destino = `torpe-${nombre}`;
        copyFileSync(join(fotos, nombre), join(carpeta, subidas, destino));
        cambiarJSON(carpeta, c.archivo, c.ruta, () => `/${subidas}/${destino}`);
      }]);
    }
  } else if (d.type === "select") {
    lista.push(["vaciar", "no elige ninguna opción", true, cambiar(() => BORRAR)]);
    lista.push(["opcion-rara", "queda una opción que no está en la lista", false, cambiar(() => "Otra")]);
  } else if (d.type === "number") {
    lista.push(["vaciar", "deja el número vacío", true, cambiar(() => BORRAR)]);
    lista.push(["texto", "escribe letras", false, cambiar(() => "tres")]);
  } else {
    for (const [n, e, r, f] of TEXTOS) lista.push([n, e, r, cambiar(f)]);
  }

  return lista.map(([cambio, explicacion, realista, aplicar]) => ({
    id: `${campo} · ${cambio}`,
    campo,
    tipoCampo: d.list && d.type !== "object" ? `${d.type}[]` : d.type,
    cambio,
    explicacion,
    realista,
    aplicar,
  }));
}

export function generarMutaciones(campos: Campo[]): Mutacion[] {
  return campos.flatMap(mutacionesDe);
}
