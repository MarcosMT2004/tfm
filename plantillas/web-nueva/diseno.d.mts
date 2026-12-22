// Los tipos de diseno.mjs, para que la app (TypeScript) lo pueda usar. A la web no le hace falta.
export interface DatosDeWeb {
  titulo: string;
  lema?: string;
  presentacion?: string;
  foto?: string;
  foto_alt?: string;
  servicios_titulo?: string;
  servicios?: { nombre: string; descripcion?: string; precio?: string }[];
  galeria?: { foto: string; alt?: string }[];
  direccion?: string;
  horario?: string;
  telefono?: string;
  contacto?: string;
  boton?: string;
  enlace_contacto?: string;
}
export const ESTILOS: string[];
export function esc(t?: string): string;
export function contraste(a: string, b: string): number;
export function colores(color?: string): { marca: string; encima: string; texto: string };
export function pagina(datos: DatosDeWeb, opciones?: { estilo?: string; color?: string; dibujo?: string; estilos?: string; boceto?: string }): string;
