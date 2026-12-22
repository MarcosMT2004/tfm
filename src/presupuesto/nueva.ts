// Presupuesto de una web nueva (ronda 13, función 2). El de «presupuesto.ts» es para arreglar una web que ya existe
// y va por horas; este es para hacerla de cero y va a precio cerrado, según el tipo de web y los extras.
//
// Los precios son de Marcos y este código es público: aquí van a cero y los suyos se guardan solo en su ordenador.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { esc } from "../app/vista.js";
import { cabecera, cadaMes, colorBueno, cuentas, dia, euros, leerNumero, mayuscula } from "./presupuesto.js";

export interface TipoDeWeb {
  nombre: string;
  incluye: string[];
  precio: number;
}
export interface Extra {
  nombre: string;
  precio: number;
}
export interface Tarifas {
  tipos: TipoDeWeb[];
  extras: Extra[];
  cuota: number;
  /** Qué parte se paga al empezar, en %. */
  aCuenta: number;
  rondas: number;
  /** En cuántas semanas se entrega (sale en la hoja de encargo). */
  semanas: number;
}

const ARCHIVO = process.env.TARIFAS ?? join("datos", "tarifas.json");

/** Lo que lleva cualquiera, sea del tipo que sea. */
const SIEMPRE = ["Diseño hecho para tu negocio, no una plantilla", "Se ve bien en el móvil", "Un panel para que cambies tú los textos y las fotos", "Preparada para salir en Google", "Aviso legal, privacidad y cookies"];

export const DE_SERIE: Tarifas = {
  tipos: [
    { nombre: "Una página", incluye: ["Todo en una sola página", "Contacto, mapa y botón de WhatsApp"], precio: 0 },
    { nombre: "Web básica", incluye: ["Inicio, servicios, galería y contacto", "Mapa y botón de WhatsApp"], precio: 0 },
    { nombre: "Restaurante", incluye: ["La carta con sus precios, y en PDF con código QR", "Reservas por WhatsApp o formulario", "Horarios y mapa"], precio: 0 },
    { nombre: "Estética y belleza", incluye: ["Tratamientos con sus precios", "Galería de trabajos", "Citas y enlace a Instagram"], precio: 0 },
    { nombre: "Tienda o reservas", incluye: ["Catálogo", "Pagos o reservas en la propia web", "Panel para gestionar los pedidos"], precio: 0 },
  ],
  extras: ["Dominio y alojamiento (un año)", "Ficha de Google con fotos y horario", "Sesión de fotos", "Logo sencillo", "Textos redactados"].map((nombre) => ({ nombre, precio: 0 })),
  cuota: 0,
  aCuenta: 50,
  rondas: 2,
  semanas: 3,
};

export const leerTarifas = (archivo = ARCHIVO): Tarifas => (existsSync(archivo) ? { ...DE_SERIE, ...JSON.parse(readFileSync(archivo, "utf-8")) } : DE_SERIE);

/** Guarda los precios tal como han quedado en la pantalla, para no escribirlos cada vez. */
export function guardarPrecios(v: Record<string, string>, archivo = ARCHIVO) {
  const t = leerTarifas(archivo);
  const nuevas: Tarifas = {
    tipos: t.tipos.map((x, i) => ({ ...x, precio: leerNumero(v[`t${i}`]) ?? x.precio })),
    extras: t.extras.map((x, i) => ({ ...x, precio: leerNumero(v[`x${i}`]) ?? x.precio })),
    cuota: leerNumero(v.cuota) ?? 0,
    aCuenta: Math.min(100, leerNumero(v.aCuenta) ?? 0),
    rondas: leerNumero(v.rondas) ?? 0,
    semanas: leerNumero(v.semanas) ?? t.semanas,
  };
  mkdirSync(dirname(archivo), { recursive: true });
  writeFileSync(archivo, JSON.stringify(nuevas, null, 2) + "\n");
}

/** El total en dos pagos, en céntimos. El segundo es lo que queda: así siempre suman el total. */
export function plazos(total: number, aCuenta: number): [number, number] {
  const primero = Math.round((total * aCuenta) / 100);
  return [primero, total - primero];
}

export interface WebNueva {
  cliente?: string;
  marca?: string;
  color: string;
  fecha: string;
  dias: number;
  iva: number;
  aCuenta: number;
  rondas: number;
  semanas?: number;
  cuota: number;
  tipo: TipoDeWeb;
  extras: Extra[];
}

const partidasDe = (d: WebNueva) => [{ que: `Web nueva: ${d.tipo.nombre.toLowerCase()}`, precio: d.tipo.precio }, ...d.extras.map((x) => ({ que: x.nombre, precio: x.precio }))];
/** Lo que se paga, en céntimos. Lo usan el presupuesto y la hoja de encargo: así nunca dicen cosas distintas. */
// «una hora» a ese precio: así las cuentas (y el redondeo) son las mismas que en el otro presupuesto
export const totalDe = (d: WebNueva) => cuentas([{ que: "", horas: 1 }], partidasDe(d).reduce((n, p) => n + Math.round(p.precio * 100), 0) / 100, d.iva);
/** Todo lo que lleva la web, sin contar los extras. */
export const incluido = (d: WebNueva) => [...d.tipo.incluye, ...SIEMPRE];

export function htmlDeWebNueva(d: WebNueva): string {
  const partidas = partidasDe(d);
  const lineas = partidas.map((p) => Math.round(p.precio * 100));
  const c = totalDe(d);
  const [primero, segundo] = plazos(c.total, d.aCuenta);
  const hasta = new Date(Date.parse(d.fecha) + d.dias * 86_400_000);
  return `${cabecera(colorBueno(d.color), `Presupuesto${d.cliente ? ` para ${esc(d.cliente)}` : ""}`)}
<section class="portada"><p>${d.marca ? `${esc(d.marca)} · ` : ""}${dia(new Date(d.fecha))}</p><h1>Una web nueva${d.cliente ? `<br>para ${esc(d.cliente)}` : ""}</h1><p>Presupuesto cerrado: lo que pone aquí es lo que cuesta.</p></section>
<main class="nueva">
<h2>Qué incluye</h2>
<ul class="incluye">${[...incluido(d), ...(d.rondas ? [`${d.rondas === 1 ? "Una ronda" : `${d.rondas} rondas`} de cambios antes de publicarla`] : [])].map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
<h2>Cuánto cuesta</h2>
<ul class="partidas">${partidas.map((p, i) => `<li><div><h3>${esc(mayuscula(p.que))}</h3></div><b>${euros(lineas[i])}</b></li>`).join("")}</ul>
<div class="total">${d.iva ? `<span>Sin IVA</span><span>${euros(c.base)}</span><span>IVA (${d.iva} %)</span><span>${euros(c.iva)}</span>` : ""}<strong>Total</strong><b>${euros(c.total)}</b></div>
${d.aCuenta > 0 && d.aCuenta < 100 ? `<div class="pagos"><div>${d.aCuenta} % al empezar<b>${euros(primero)}</b></div><div>El resto, al entregarla<b>${euros(segundo)}</b></div></div>` : ""}
${cadaMes(d.cuota)}
<div class="firma"><p>Este precio vale hasta el ${dia(hasta)}.${d.iva ? (d.cuota ? " La cuota va sin IVA." : "") : " No incluye IVA."}</p><div>Conforme</div></div>
</main></body></html>`;
}
