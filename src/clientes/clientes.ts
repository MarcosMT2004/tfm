// «Clientes y cobros» (ronda 14, función 2). Desde que se habla con un negocio hasta que paga: en qué punto está, qué
// toca hacer y cuándo, y qué debe. Son solo cuentas y fechas. NO hace facturas: eso exige un programa que cumpla el
// reglamento de facturación (Veri*Factu), y Hacienda tiene uno gratis.
import { idDesde } from "../app/registro.js";
import { plazos } from "../presupuesto/nueva.js";

export const FASES = ["Por hablar", "Maqueta enseñada", "Presupuesto enviado", "En marcha", "Publicada", "No ha salido"] as const;
export const [POR_HABLAR, MAQUETA, PRESUPUESTO, EN_MARCHA, PUBLICADA, PERDIDO] = [0, 1, 2, 3, 4, 5];

export interface Pago {
  que: string;
  centimos: number;
  /** Desde qué día se le puede pedir. Sin fecha, todavía no toca. */
  vence?: string;
  pagado?: string;
}
export interface Cliente {
  id: string;
  nombre: string;
  fase: number;
  creado: string;
  siguiente?: { que: string; fecha: string };
  pagos: Pago[];
  cuota?: { centimos: number; desde: string; pagadas: string[] }; // meses «2026-12»
  /** Lo que se cobró de cuota cada mes, en céntimos: si después sube o se quita, lo ya cobrado no cambia. */
  cobradas?: Record<string, number>;
  /** El último que se le hizo: su precio (con IVA) y lo que se puso en la pantalla, para volver a abrirlo. */
  presupuesto?: { centimos: number; aCuenta: number; cuota: number; fecha: string; pantalla: string; valores: Record<string, string> };
  /** Cuándo se renueva el dominio (cada año, el mismo día). */
  renueva?: string;
}

const sumarDias = (dia: string, n: number) => new Date(Date.parse(dia) + n * 86_400_000).toISOString().slice(0, 10);
export const nuevoCliente = (nombre: string, ocupados: string[], hoy: string): Cliente => ({ id: idDesde(nombre, ocupados), nombre, fase: POR_HABLAR, creado: hoy, pagos: [] });

const mesSiguiente = (hoy: string) => {
  const [a, m] = hoy.split("-").map(Number);
  return m === 12 ? `${a + 1}-01` : `${a}-${String(m + 1).padStart(2, "0")}`;
};

/** Al cambiar de punto se apunta solo lo que toca después: lo que más se olvida es volver a preguntar. */
export function pasarA(c: Cliente, fase: number, hoy: string, trato?: { centimos: number; aCuenta: number }): Cliente {
  const sig: Record<number, Cliente["siguiente"]> = {
    [MAQUETA]: { que: "Preguntarle qué le ha parecido la maqueta", fecha: sumarDias(hoy, 3) },
    [PRESUPUESTO]: { que: "Preguntarle por el presupuesto", fecha: sumarDias(hoy, 5) },
    [EN_MARCHA]: { que: "Mirar si ha mandado las fotos y los textos", fecha: sumarDias(hoy, 7) },
  };
  let pagos = c.pagos;
  if (fase === EN_MARCHA && trato?.centimos && !pagos.length) {
    const [primero, segundo] = plazos(trato.centimos, trato.aCuenta);
    pagos = [...(primero ? [{ que: "Al empezar", centimos: primero, vence: hoy }] : []), ...(segundo ? [{ que: "Al entregarla", centimos: segundo }] : [])];
  }
  if (fase === PUBLICADA) pagos = pagos.map((p) => (p.vence ? p : { ...p, vence: hoy })); // si se publicó sin pedirlo, toca ya
  // la cuota que se presupuestó empieza el mes después de publicarla
  const cuota = c.cuota ?? (fase === PUBLICADA && c.presupuesto?.cuota ? { centimos: c.presupuesto.cuota, desde: mesSiguiente(hoy), pagadas: [] } : undefined);
  return { ...c, fase, pagos, siguiente: sig[fase], ...(cuota ? { cuota } : {}) };
}

/** La web está lista y el cliente la ha visto: el pago que queda ya se puede pedir, sin esperar a publicarla. */
export const yaSeCobra = (c: Cliente, i: number, hoy: string): Cliente => ({ ...c, pagos: c.pagos.map((p, n) => (n !== i || p.vence ? p : { ...p, vence: hoy })) });

/** Los meses de cuota que ya tocan y no están pagados. */
export function cuotasPendientes(c: Cliente, hoy: string): string[] {
  if (!c.cuota || c.fase === PERDIDO) return [];
  const meses: string[] = [];
  let [a, m] = c.cuota.desde.split("-").map(Number);
  for (let mes = c.cuota.desde; mes <= hoy.slice(0, 7) && meses.length < 60; ) {
    if (!c.cuota.pagadas.includes(mes)) meses.push(mes);
    if (++m > 12) (m = 1), a++;
    mes = `${a}-${String(m).padStart(2, "0")}`;
  }
  return meses;
}

/** Lo cobrado de cuota, mes a mes. Lo que se apuntó antes de guardar el precio de cada mes cuenta con el de ahora. */
export const cuotasCobradas = (c: Cliente): Record<string, number> => ({ ...Object.fromEntries((c.cuota?.pagadas ?? []).map((m) => [m, c.cuota!.centimos])), ...c.cobradas });

/** La próxima renovación del dominio a partir de hoy. */
export function proximaRenovacion(c: Cliente, hoy: string): string | undefined {
  if (!c.renueva) return undefined;
  const dia = c.renueva.slice(4).replace("-02-29", "-02-28"); // casi ningún año tiene 29 de febrero
  const este = hoy.slice(0, 4) + dia;
  return este >= hoy ? este : Number(hoy.slice(0, 4)) + 1 + dia;
}

export interface Toca {
  id: string;
  nombre: string;
  que: string;
  hacer: string;
  fecha: string;
  cobro?: boolean;
  /** El botón que lo da por hecho: lo que dice y a dónde se manda. */
  accion?: { texto: string; ruta: string };
}
export const NOMBRE_MES = (mes: string) => new Date(`${mes}-15T12:00:00Z`).toLocaleDateString("es-ES", { month: "long", year: "numeric", timeZone: "UTC" });
export const eur = (c: number) => `${(c / 100).toLocaleString("es-ES", { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2, useGrouping: "always" } as Intl.NumberFormatOptions)} €`;

/** Lo que toca hoy (o tocaba antes y sigue sin hacer), de lo más viejo a lo más nuevo. */
export function loQueToca(cs: Cliente[], hoy: string): Toca[] {
  return cs
    .flatMap((c): Toca[] => {
      const de = { id: c.id, nombre: c.nombre };
      if (c.fase === PERDIDO) return [];
      const r = proximaRenovacion(c, hoy), meses = cuotasPendientes(c, hoy);
      return [
        ...(c.siguiente && c.siguiente.fecha <= hoy ? [{ ...de, que: c.siguiente.que, hacer: "Cuando lo hagas, márcalo", fecha: c.siguiente.fecha, accion: { texto: "Hecho", ruta: "hecho" } }] : []),
        ...c.pagos.flatMap((p, i) => (!p.pagado && p.vence && p.vence <= hoy ? [{ ...de, que: `Cobrar ${eur(p.centimos)}: ${p.que.toLowerCase()}`, hacer: "Cuando te pague, márcalo", fecha: p.vence, cobro: true, accion: { texto: "Pagado", ruta: `pago/${i}` } }] : [])),
        ...(meses.length ? [{ ...de, que: `Cobrar ${eur(meses.length * c.cuota!.centimos)}: ${meses.length === 1 ? `la cuota de ${NOMBRE_MES(meses[0])}` : `${meses.length} cuotas, desde ${NOMBRE_MES(meses[0])}`}`, hacer: "Cuando te pague, márcalo", fecha: `${meses[0]}-01`, cobro: true, accion: { texto: "Pagado", ruta: "cuotas" } }] : []),
        ...(r && r <= sumarDias(hoy, 30) ? [{ ...de, que: `El dominio se renueva el ${new Date(r).toLocaleDateString("es-ES", { day: "numeric", month: "long", timeZone: "UTC" })}`, hacer: "Comprueba que la tarjeta del registro sigue valiendo", fecha: hoy }] : []),
      ];
    })
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
}

/** Las tres cifras de arriba, en céntimos: lo que ya se puede cobrar, lo que entra cada mes y lo cobrado este año. */
export function cuentasDe(cs: Cliente[], hoy: string): { deben: number; alMes: number; cobrado: number } {
  const vivos = cs.filter((c) => c.fase !== PERDIDO), ano = hoy.slice(0, 4);
  const suma = (ns: number[]) => ns.reduce((a, b) => a + b, 0);
  return {
    deben: suma(vivos.map((c) => suma(c.pagos.filter((p) => !p.pagado && p.vence && p.vence <= hoy).map((p) => p.centimos)) + cuotasPendientes(c, hoy).length * (c.cuota?.centimos ?? 0))),
    alMes: suma(vivos.map((c) => c.cuota?.centimos ?? 0)),
    cobrado: suma(cs.map((c) => suma(c.pagos.filter((p) => p.pagado?.startsWith(ano)).map((p) => p.centimos)) + suma(Object.entries(cuotasCobradas(c)).filter(([m]) => m.startsWith(ano)).map(([, n]) => n)))),
  };
}
