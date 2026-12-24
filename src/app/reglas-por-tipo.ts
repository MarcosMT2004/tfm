// Las reglas del panel, juntas por lo que evitan. Una web puede tener más de cien (una por campo y límite), y en
// una tabla nadie las lee: aquí salen en cinco o seis filas («Que no se pueda pegar código · 24 campos»), se
// aceptan de golpe y, quien quiera, abre la fila y elige campo a campo.
import YAML from "yaml";
import { campoLegible, razonClara, reglaLegible, type Regla } from "./explicar.js";

export interface CampoDeRegla {
  nombre: string; // como sale en el panel del cliente
  limite: string; // «hasta 24 letras»; vacío si no hay nada que concretar
  indices: number[]; // qué reglas son, por su posición en la lista de la web
  porque: string;
}
export interface TipoDeRegla {
  id: string;
  titulo: string;
  explica: string;
  campos: CampoDeRegla[];
}

const palabraLarga = (r: Regla) => r.mensaje?.match(/^Ninguna palabra de más de (\d+) letras/)?.[1];

/** Los tipos, de lo más grave a lo menos. El primero que diga que sí se queda la regla. */
const TIPOS: { id: string; titulo: string; explica: string; es: (r: Regla) => boolean; limite: (r: Regla) => string }[] = [
  { id: "codigo", titulo: "Que no se pueda pegar código", explica: "Si alguien pega algo con los signos < y >, la página podría ejecutarlo.", es: (r) => r.clave === "pattern" && /signos? </.test(r.mensaje ?? ""), limite: () => "" },
  { id: "palabras", titulo: "Que no quepan palabras larguísimas", explica: "Un enlace pegado o una palabra sin espacios se sale de la pantalla en el móvil.", es: (r) => r.clave === "pattern" && !!palabraLarga(r), limite: (r) => `hasta ${palabraLarga(r)} letras` },
  { id: "vacio", titulo: "Que no se quede vacío", explica: "Si se borra, en la web queda un hueco.", es: (r) => ["required", "minlength", "list.min"].includes(r.clave), limite: (r) => (r.clave === "required" ? "" : reglaLegible(r).toLowerCase()) },
  { id: "fotos", titulo: "Que las fotos no pesen demasiado", explica: "Una foto enorme tarda mucho en verse o no deja publicar la web.", es: (r) => r.clave === "maxsize", limite: (r) => `hasta ${String(r.valor).replace(/(\d)MB$/i, "$1 MB")}` },
  { id: "largo", titulo: "Que no haya textos ni listas demasiado largos", explica: "Más de lo que cabe descoloca la página.", es: (r) => ["maxlength", "list.max"].includes(r.clave), limite: (r) => reglaLegible(r).toLowerCase() },
  { id: "numeros", titulo: "Que los números tengan sentido", explica: "Un número fuera de lo normal rompe el orden o la cuenta.", es: (r) => ["min", "max"].includes(r.clave), limite: (r) => reglaLegible(r).toLowerCase() },
  { id: "otras", titulo: "Otras", explica: "Las que pide el código de esta web.", es: () => true, limite: (r) => reglaLegible(r) },
];

let ultimo: { texto: string; panel: any } | undefined; // se pregunta una vez por regla: leer el panel es lento

/** «Portada › Obras › Qué se ve en la foto»: los nombres del panel. Sin panel, lo que se saque de los datos. */
export function nombreEnElPanel(textoPanel: string | undefined, r: Pick<Regla, "campo"> & Partial<Regla>): string {
  if (!textoPanel) return campoLegible(r.campo);
  if (ultimo?.texto !== textoPanel) ultimo = { texto: textoPanel, panel: YAML.parse(textoPanel) };
  const entradas: any[] = ultimo.panel?.content ?? [];
  const seccion = r.campo.split(/[.›\s«[]/)[0];
  let nodo = entradas.find((x) => x.name === seccion) ?? entradas[r.defRuta?.entrada ?? -1];
  if (!nodo) return campoLegible(r.campo);
  // las aclaraciones entre paréntesis son para quien rellena el campo; aquí estorban
  const suyo = (n: any, nombre: string) => String(n?.label ?? campoLegible(nombre)).replace(/\s*\([^)]*\)\s*$/, "");
  const partes = [suyo(nodo, seccion)];
  // «inicio.obras[0].alt» → obras, alt
  for (const nombre of r.defRuta?.nombres ?? r.campo.replace(/\[\d+\]/g, "").split(".").slice(1)) partes.push(suyo((nodo = nodo?.fields?.find((f: any) => f.name === nombre)), nombre));
  return partes.join(" › ");
}

export function agruparPorTipo(reglas: Regla[], cuales: number[], textoPanel?: string): TipoDeRegla[] {
  const salida = TIPOS.map((t) => ({ id: t.id, titulo: t.titulo, explica: t.explica, campos: [] as CampoDeRegla[] }));
  for (const i of cuales) {
    const r = reglas[i];
    const k = TIPOS.findIndex((t) => t.es(r));
    const nombre = nombreEnElPanel(textoPanel, r);
    const limite = TIPOS[k].limite(r);
    const igual = salida[k].campos.find((c) => c.nombre === nombre && c.limite === limite);
    if (igual) igual.indices.push(i);
    else salida[k].campos.push({ nombre, limite, indices: [i], porque: razonClara(r.porque) });
  }
  return salida.filter((t) => t.campos.length);
}

/** Las reglas elegidas, para el texto de la propuesta: primero lo que evitan, juntas; el campo a campo, plegado. */
export function explicarElegidas(reglas: Regla[], elegidas: number[], textoPanel?: string): string[] {
  return [
    ...agruparPorTipo(reglas, elegidas, textoPanel).map((t) => `- **${t.titulo}** (${t.campos.length} ${t.campos.length === 1 ? "campo" : "campos"}). ${t.explica}`),
    "",
    "<details><summary>Campo a campo</summary>",
    "",
    "Lo que pone «medida» sale de un fallo que se vio al probar una copia de la web; «de tu contenido», de lo que ya tiene escrito.",
    "",
    ...elegidas.map((i) => `- **${nombreEnElPanel(textoPanel, reglas[i])}**: ${reglaLegible(reglas[i])} (${reglas[i].origen === "datos de la web" ? "de tu contenido" : "medida"}: ${razonClara(reglas[i].porque)})`),
    "",
    "</details>",
  ];
}
