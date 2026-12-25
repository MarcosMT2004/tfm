// El Guardián y el comprobador propio de la web. Cuando ese script (el «check:content» del Portfolio)
// frena un cambio, solo dice su mensaje, a veces en otro idioma («内容检查失败»). Aquí se leen sus reglas
// con el mismo lector que usa el buscador de reglas (cliente-torpe/comprobador.ts) y se mira cuál ha
// dejado de cumplirse con este cambio, para decirle al cliente qué campo es y qué hacer.
//
// 1. Se ejecuta el comprobador en la versión nueva. Si no frena, no hay nada que explicar (así un
//    simple aviso del script, como «foto de más de 2 MB», nunca para la publicación).
// 2. Si frena, cada regla leída se mira en las dos versiones. Solo cuenta la que se cumplía antes y ya
//    no: lo que ya estaba mal en la publicada no es culpa de este cambio.
// 3. Si el script tiene varios límites del mismo tipo (avisa con 2 MB, frena con 5 MB), el que frena es
//    el más permisivo: los otros son consejos.
import { execSync } from "node:child_process";
import { conLimites } from "../limites.js";
import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { leerDatos } from "../cliente-torpe/datos.js";
import { CampoPanel } from "../cliente-torpe/panel.js";
import { buscarComprobadores, leerComprobador, Pista } from "../cliente-torpe/comprobador.js";
import { ArchivoDeDatos, corto, Diferencias } from "./cambios.js";
import { Aviso } from "./comprobaciones.js";

/** Un valor concreto de un campo en una entrada: dónde está (para el cliente) y cuánto vale. */
interface Valor {
  donde: string; // «Proyectos «b» › Orden», o «… › Fotos (nº 3) › Texto alternativo»
  valor: any;
  def?: CampoPanel;
}

function frena(carpeta: string, orden: string): boolean {
  try {
    execSync(conLimites(orden), { cwd: carpeta, stdio: "pipe", timeout: 120_000 });
    return false;
  } catch {
    return true;
  }
}

/** Los valores de un campo («photos.alt») en una entrada, con el nombre que les da el panel. */
export function valoresDeCampo(datos: any, f: ArchivoDeDatos, nombres: string[]): Valor[] {
  // un archivo que es una lista entera (noticias.json = [ … ]): se empieza por cada elemento
  let actuales: Valor[] = Array.isArray(datos) ? datos.map((x, n) => ({ donde: `${f.etiqueta} (nº ${n + 1})`, valor: x })) : [{ donde: f.etiqueta, valor: datos }];
  let defs: CampoPanel[] | undefined = f.campos;
  for (const [i, nombre] of nombres.entries()) {
    const def: CampoPanel | undefined = defs?.find((d) => d.name === nombre);
    const siguientes: Valor[] = [];
    for (const a of actuales) {
      const v = a.valor?.[nombre];
      const donde = `${a.donde} › ${def?.label ?? nombre}`;
      // una lista por la que se baja (photos → alt): un valor por elemento
      if (i < nombres.length - 1 && Array.isArray(v)) v.forEach((x, n) => siguientes.push({ donde: `${donde} (nº ${n + 1})`, valor: x, def }));
      else siguientes.push({ donde, valor: v, def });
    }
    actuales = siguientes;
    defs = def?.fields;
  }
  return actuales;
}

/** El archivo de una foto escrita en los datos («/img/a.jpg»), dentro de la carpeta de la web. */
function archivoDeFoto(carpeta: string, valor: string, medios: Diferencias["medios"]): string | undefined {
  const rel = valor.replace(/^\/+/, "");
  const candidatos = [rel, ...medios.map((m) => join(m.input, rel.slice(m.output.replace(/^\/+/, "").length)))];
  return candidatos.map((c) => join(carpeta, c)).find(existsSync);
}

/** ¿Este valor incumple la regla? Devuelve qué pasa y qué hacer, o nada si la cumple. */
function incumple(p: Pista, v: Valor, archivo: string, carpeta: string, todas: { archivo: string; datos: any; f: ArchivoDeDatos }[], medios: Diferencias["medios"]): { que: string; hacer: string } | undefined {
  const x = v.valor;
  switch (p.clave) {
    case "required":
      return x === undefined || x === null || x === "" ? { que: "es obligatorio y está vacío", hacer: "rellénalo" } : undefined;
    case "pattern":
      return typeof x === "string" && !new RegExp(p.valor).test(x) ? { que: `pone ${corto(x)}, que no tiene el formato que pide la web`, hacer: "escríbelo como dice la descripción del campo o como estaba antes" } : undefined;
    case "list.max":
      return Array.isArray(x) && x.length > p.valor ? { que: `tiene ${x.length} elementos y la web admite como mucho ${p.valor}`, hacer: `quita ${x.length - p.valor}` } : undefined;
    case "list.min":
      return !Array.isArray(x) || x.length < p.valor ? { que: `necesita al menos ${p.valor} ${p.valor === 1 ? "elemento" : "elementos"}`, hacer: "añade los que falten" } : undefined;
    case "valores":
      return !p.valor.includes(x) ? { que: `pone ${corto(x)}, que no es una de las opciones que acepta la web (${p.valor.join(", ")})`, hacer: "elige una de esas opciones" } : undefined;
    case "igual-al-archivo": {
      const nombre = archivo.split("/").pop()!.replace(/\.\w+$/, "");
      return x !== nombre ? { que: `pone ${corto(x)}, y tiene que coincidir con el nombre del archivo de esta entrada («${nombre}»)`, hacer: `déjalo como estaba («${nombre}»); si quieres otro, crea una entrada nueva con ese nombre` } : undefined;
    }
    case "unico": {
      if (x === undefined || x === null || x === "") return undefined;
      const otra = todas.find((o) => o.archivo !== archivo && valoresDeCampo(o.datos, o.f, p.nombres).some((w) => JSON.stringify(w.valor) === JSON.stringify(x)));
      return otra ? { que: `pone ${corto(x)}, que ya usa ${otra.f.etiqueta}; la web no admite dos iguales`, hacer: "pon otro que no se repita" } : undefined;
    }
    case "maxsize": {
      if (typeof x !== "string" || v.def?.type !== "image") return undefined;
      const foto = archivoDeFoto(carpeta, x, medios);
      const limite = parseFloat(p.valor) * 1024 * 1024;
      if (!foto || statSync(foto).size <= limite) return undefined;
      return { que: `la foto «${x.split("/").pop()}» pesa ${(statSync(foto).size / 1048576).toFixed(1)} MB y la web acepta como mucho ${p.valor}`, hacer: "reduce la foto (por ejemplo, a 2000 píxeles de ancho) y súbela otra vez" };
    }
  }
}

export function avisosDelComprobador(antes: string, despues: string, construir: string, dif: Diferencias): Aviso[] {
  const avisos: Aviso[] = [];
  for (const comp of buscarComprobadores(despues, construir)) {
    if (!frena(despues, comp.orden)) continue;
    let pistas = leerComprobador(comp.codigo);
    // de varios límites de tamaño, frena el mayor; de varios mínimos de elementos para el mismo campo, el menor
    const mayorMB = Math.max(...pistas.filter((p) => p.clave === "maxsize").map((p) => parseFloat(p.valor)));
    pistas = pistas.filter((p) => p.clave !== "maxsize" || parseFloat(p.valor) === mayorMB);
    pistas = pistas.filter((p) => p.clave !== "list.min" || !pistas.some((q) => q.clave === "list.min" && q.nombres.join(".") === p.nombres.join(".") && q.valor < p.valor));

    // las entradas que lee este comprobador: su carpeta (o el archivo) aparece escrita en el código
    const lee = (archivo: string) => {
      const dir = archivo.includes("/") ? archivo.slice(0, archivo.lastIndexOf("/")) : archivo;
      return [dir, archivo].some((t) => comp.codigo.includes(`"${t}"`) || comp.codigo.includes(`'${t}'`));
    };
    const cargar = (carpeta: string) => dif.archivos.filter((f) => lee(f.archivo) && existsSync(join(carpeta, f.archivo))).map((f) => ({ archivo: f.archivo, datos: leerDatos(join(carpeta, f.archivo), f.formato), f }));
    const ahora = cargar(despues);
    const publicada = new Map(cargar(antes).map((o) => [o.archivo, o]));

    for (const p of pistas) {
      for (const e of ahora) {
        // «maxsize» vale para todos los campos de foto de la entrada; el resto, para su campo
        const campos = p.clave === "maxsize" ? e.f.campos.filter((d) => d.type === "image").map((d) => [d.name]) : [p.nombres];
        for (const nombres of campos) {
          const vistos = valoresDeCampo(e.datos, e.f, nombres);
          const antesE = publicada.get(e.archivo);
          const valoresAntes = antesE ? valoresDeCampo(antesE.datos, antesE.f, nombres) : [];
          const antesMal = new Set(valoresAntes.filter((w) => incumple({ ...p, nombres }, w, e.archivo, antes, [...publicada.values()], dif.medios)).map((w) => w.donde));
          const sinTocar = new Set(valoresAntes.map((w) => `${w.donde}|${JSON.stringify(w.valor)}`));
          for (const w of vistos) {
            // un valor que el cliente no ha tocado no se señala (si «b» copia el orden de «a», el aviso va a «b»);
            // una foto sí, porque se puede cambiar el archivo sin cambiar su nombre
            if (p.clave !== "maxsize" && sinTocar.has(`${w.donde}|${JSON.stringify(w.valor)}`)) continue;
            const r = incumple({ ...p, nombres }, w, e.archivo, despues, ahora, dif.medios);
            if (r && !antesMal.has(w.donde)) avisos.push({ grave: true, donde: w.donde, ...r });
          }
        }
      }
    }
  }
  return avisos;
}
