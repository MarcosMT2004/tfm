// Lo que el Guardián decide sobre un cambio, en un formato que puede leer un programa (la app, el
// historial). El aviso en Markdown es para el cliente; esto es lo mismo, por campos.

// «esperando» (ronda 6, mejora 5): no rompe nada, pero toca un campo delicado y espera el visto bueno de Marcos
export type Veredicto = "publicado" | "publicado-con-avisos" | "frenado" | "sin-cambios" | "esperando";

export interface Resultado {
  version: 1;
  web: string;
  fecha: string; // ISO
  veredicto: Veredicto;
  cambios: { campo: string; antes: string; despues: string }[];
  nuevas: string[];
  borradas: string[];
  fotosNuevas: string[];
  fotosBorradas: string[];
  avisos: { grave: boolean; donde: string; que: string; hacer: string }[];
  segundos: number;
  /** Vista previa (segunda tanda, mejora 1): cuántos sitios cambian en comparacion.png. Solo si se pudo hacer. */
  vistaPrevia?: number;
  /** Arreglo con un clic (segunda tanda, mejora 2): lo que se ha preparado, en frases. Los archivos van en arreglo/. */
  arreglo?: string[];
  /** Ronda 6, mejora 5: lo delicado del cambio (precio, teléfono, página borrada…) que espera a Marcos. */
  delicados?: string[];
  /**
   * Los valores exactos que guardó el cliente cuando el cambio se frena (solo entonces). Sirven para que el
   * Cliente Torpe aprenda: el mismo valor se prueba después en todos los campos del mismo tipo de todas las
   * webs (src/cliente-torpe/aprendido.ts).
   */
  casos?: { archivo: string; ruta: (string | number)[]; tipo: string; valor: unknown; motivo: string }[];
}
