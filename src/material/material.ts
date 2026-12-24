// «Lo que falta del cliente» (ronda 13, función 3). Una web nueva se para casi siempre por lo mismo: faltan las fotos,
// los textos o los precios, y hay que acordarse de quién debe qué y escribirle otra vez. Aquí se apunta lo que llega y
// el mensaje se escribe solo, siempre con lo que falta.
import { idDesde } from "../app/registro.js";

export interface Cosa {
  que: string;
  llego?: string;
}
export interface Encargo {
  id: string;
  nombre: string;
  tipo: string;
  creado: string;
  /** La primera vez que se le pidió. */
  pedido?: string;
  /** La última, si se le ha recordado. */
  avisado?: string;
  cosas: Cosa[];
}

const FOTOS = "Fotos originales (por correo o Drive: WhatsApp les quita calidad), con permiso de quien salga en ellas";
const DE_TODAS = ["El logo en buena calidad", "Teléfono, correo, dirección y horario", "Tus redes, si quieres que salgan en la web", "El correo con el que entrarás en tu panel: ahí te avisará si un cambio no se puede publicar", "Datos para el aviso legal: nombre o empresa, NIF y domicilio", "Si ya tienes dominio, dónde lo compraste"];
export const LISTAS: Record<string, string[]> = {
  "Web básica": [FOTOS, "Qué haces, contado con tus palabras", "Tus servicios, con sus precios si quieres ponerlos", ...DE_TODAS],
  "Una página": [FOTOS, "Qué haces, contado con tus palabras", ...DE_TODAS],
  Restaurante: ["La carta con precios y alérgenos", FOTOS, "La historia del local, en unas líneas", "Cómo quieres que reserven: por WhatsApp o por teléfono", ...DE_TODAS],
  "Estética y belleza": ["Los tratamientos, con precio y duración", FOTOS, "Permiso por escrito de las personas que salen en las fotos", "Cómo quieres que pidan cita", ...DE_TODAS],
  "Tienda o reservas": ["Los productos, con precio, medidas y una foto de cada uno", FOTOS, "Zonas de envío, plazos y portes", "Cómo quieres cobrar", "Cómo son las devoluciones", ...DE_TODAS],
};

export const nuevoEncargo = (nombre: string, tipo: string, ocupados: string[], hoy = new Date().toISOString()): Encargo => ({ id: idDesde(nombre, ocupados), nombre, tipo, creado: hoy, cosas: (LISTAS[tipo] ?? LISTAS["Web básica"]).map((que) => ({ que })) });

/** Ha llegado; pulsado otra vez, no. */
export const cambiarCosa = (e: Encargo, i: number, hoy = new Date().toISOString()): Encargo => ({ ...e, cosas: e.cosas.map((c, n) => (n !== i ? c : c.llego ? { que: c.que } : { que: c.que, llego: hoy })) });

export const faltan = (e: Encargo) => e.cosas.filter((c) => !c.llego);

/** Días desde la última vez que se le pidió. undefined: todavía no se le ha pedido nada. */
export function diasEsperando(e: Encargo, ahora = Date.now()): number | undefined {
  const desde = e.avisado ?? e.pedido;
  return desde ? Math.floor((ahora - Date.parse(desde)) / 86_400_000) : undefined;
}

/** Primero a quien no se le ha pedido nada; después, quien lleva más días callado. Los completos, al final. */
export const porOrden = (es: Encargo[], ahora = Date.now()) => {
  const prisa = (e: Encargo) => (faltan(e).length ? (diasEsperando(e, ahora) ?? Infinity) : -1);
  return [...es].sort((a, b) => (prisa(a) === prisa(b) ? 0 : prisa(b) - prisa(a)));
};

const enMinuscula = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

export function mensaje(e: Encargo): string {
  const quedan = faltan(e), llegaron = e.cosas.filter((c) => c.llego);
  const lista = quedan.map((c) => `- ${c.que}`).join("\n");
  if (!quedan.length) return "Hola:\n\nYa lo tengo todo para tu web. ¡Gracias! En cuanto haya algo que ver, te lo enseño.";
  if (!e.pedido && !llegaron.length) return `Hola:\n\nPara hacer tu web necesito esto:\n\n${lista}\n\nMándamelo como te sea más fácil y según lo vayas teniendo: no hace falta que venga todo junto. Si algo no lo tienes, dímelo y lo vemos. El plazo empieza a contar cuando lo tenga todo.`;
  const gracias = llegaron.length ? "Gracias por lo que me has mandado. " : "";
  if (quedan.length === 1) return `Hola:\n\n${gracias}Para seguir con tu web solo me falta una cosa: ${enMinuscula(quedan[0].que)}.\n\nSi te lía, dímelo y lo vemos.`;
  return `Hola:\n\n${gracias}Para seguir con tu web me falta esto:\n\n${lista}\n\nVe mandándomelo según lo tengas. Si algo te lía, dímelo y lo vemos.`;
}
