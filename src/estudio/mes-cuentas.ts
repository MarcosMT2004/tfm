// Un mes con el Guardián: las cuentas. Lee lo que pasó en cada revisión (mes.ts) y dice qué se vio, qué se escapó y
// lo que solo aparece con el tiempo: cambios buenos parados por uno malo de antes, correos que dicen otra vez lo mismo
// y cambios que se pierden al deshacer.
export type Tipo = "bueno" | "despiste" | "rompe";
export interface AvisoVisto {
  grave: boolean;
  donde: string;
  que: string;
}
export interface Revision {
  dia: string; // hora simulada
  accion: "guardar" | "arreglo" | "deshacer" | "visto-bueno";
  sesion: string; // qué parte del guion es
  que: string;
  tipo: Tipo; // decidido en el guion, antes de probar nada
  veredicto: string;
  avisos: AvisoVisto[];
  correo: boolean; // ¿le llega un correo al cliente?
  pendientes: string[]; // cambios que rompen la web y siguen guardados sin arreglar
  publica: string[]; // cambios que llegan a la web con esta revisión
  pierde: string[]; // cambios buenos que se ha llevado «Deshacer»
  segundos: number;
}

export function contarMes(rs: Revision[]) {
  const guardados = rs.filter((r) => r.accion === "guardar");
  const clave = (a: AvisoVisto) => a.que;
  const nuevos = new Map(rs.map((r, i) => [r, r.avisos.filter((a) => !(rs[i - 1]?.avisos ?? []).some((b) => clave(b) === clave(a)))]));
  const buenos = guardados.filter((r) => r.tipo === "bueno");
  const rompen = guardados.filter((r) => r.tipo === "rompe");
  const despistes = guardados.filter((r) => r.tipo === "despiste");
  const frenado = (r: Revision) => r.veredicto === "frenado";
  const correos = rs.filter((r) => r.correo);
  const firma = (r: Revision) => r.avisos.filter((a) => a.grave).map(clave).sort().join("|");
  // horas desde que guarda algo bueno hasta que se ve en la web
  const cuando = new Map(rs.flatMap((r) => r.publica.map((id) => [id, r.dia] as const)));
  const horas = buenos.filter((r) => cuando.has(r.sesion)).map((r) => (Date.parse(cuando.get(r.sesion)!) - Date.parse(r.dia)) / 3600e3);
  const perdidos = [...new Set(rs.flatMap((r) => r.pierde))];
  return {
    guardados: guardados.length,
    revisiones: rs.length,
    buenos: buenos.length,
    buenosPublicadosAlMomento: horas.filter((h) => h === 0).length,
    buenosConAviso: buenos.filter((r) => nuevos.get(r)!.length).length,
    buenosFrenadosSinMotivo: buenos.filter((r) => frenado(r) && !r.pendientes.length).length,
    arrastrados: guardados.filter((r) => r.tipo !== "rompe" && frenado(r) && r.pendientes.some((p) => p !== r.sesion)).length,
    despistes: despistes.length,
    despistesVistos: despistes.filter((r) => nuevos.get(r)!.length).length,
    rompen: rompen.length,
    rompenFrenados: rompen.filter(frenado).length,
    correos: correos.length,
    correosRepetidos: correos.filter((r, i) => firma(r) && i > 0 && firma(r) === firma(correos[i - 1])).length,
    vistosBuenos: rs.filter((r) => r.accion === "visto-bueno").length,
    horasMax: Math.max(0, ...horas),
    sinPublicar: buenos.map((r) => r.sesion).filter((id) => !cuando.has(id)),
    perdidos,
  };
}
