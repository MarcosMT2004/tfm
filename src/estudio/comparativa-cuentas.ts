// Las cuentas de la comparativa: cuántos cambios malos ve cada herramienta y cuántas veces avisa sin motivo.
export interface Mirada {
  rotos: string[]; // direcciones que no cargan o enlaces mal escritos
  html: Record<string, string>;
  capturas: Record<string, string>; // «index.html 390» → PNG en base64
}

export interface Fila {
  web: string;
  caso: string;
  malo: boolean;
  reserva?: boolean; // web que no se miró hasta tener el Guardián terminado
  generar: boolean; // true = esta herramienta avisa de este cambio
  enlaces: boolean;
  html: boolean;
  capturas: boolean;
  guardian: boolean;
  guardianAntes?: boolean; // lo que decía la primera vez, antes de arreglarlo con esta comparativa
  frenado: boolean;
  motivo: string[]; // lo que dice el Guardián
  detalle?: { rotos: string[]; distinto: number };
}

export const HERRAMIENTAS = [
  { id: "generar", nombre: "Nada (solo publicar)" },
  { id: "html", nombre: "Validador de HTML" },
  { id: "enlaces", nombre: "Buscador de enlaces rotos" },
  { id: "capturas", nombre: "Comparar capturas" },
  { id: "guardian", nombre: "Guardián" },
] as const;

/** Lo que hay en «ahora» y no estaba «antes», contando las repeticiones. */
export function novedades(antes: string[], ahora: string[]): string[] {
  const quedan = [...antes];
  return ahora.filter((x) => {
    const i = quedan.indexOf(x);
    if (i < 0) return true;
    quedan.splice(i, 1);
    return false;
  });
}

export function contarHerramientas(filas: Fila[]) {
  const malos = filas.filter((f) => f.malo), normales = filas.filter((f) => !f.malo);
  return HERRAMIENTAS.map((h) => ({ ...h, ve: malos.filter((f) => f[h.id]).length, malos: malos.length, molesta: normales.filter((f) => f[h.id]).length, normales: normales.length }));
}

/** Tapa los teléfonos y los correos: los resultados van a un repositorio público y el panel de un cliente puede llevar el suyo. */
export function sinDatosPersonales(t: string): string {
  // primero los de fuera, con su prefijo («+56 9 1234 567») o como en Estados Unidos («(312) 555-0142»)
  t = t.replace(/\+\d{1,3}(?:[ .()-]{0,2}\d){6,}/g, "[teléfono]").replace(/\(?(?<!\d)\d{3}\)?[ .-]\d{3}[ .-]\d{3,4}(?!\d)/g, "[teléfono]");
  return t.replace(/(?<!\d)[6789](?:[ .-]?\d){8}(?!\d)/g, "[teléfono]").replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, "[correo]");
}
