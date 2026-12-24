// Los tipos de diseno.mjs, para que la app (TypeScript) lo pueda usar. A la web no le hace falta.
export interface DatosDeWeb {
  titulo: string;
  lema?: string;
  presentacion?: string;
  foto?: string;
  foto_alt?: string;
  servicios_titulo?: string;
  servicios?: { nombre: string; descripcion?: string; precio?: string; apartado?: string }[];
  galeria?: { foto: string; alt?: string }[];
  direccion?: string;
  horario?: string;
  telefono?: string;
  contacto?: string;
  boton?: string;
  enlace_contacto?: string;
  instagram?: string;
}
export const ESTILOS: string[];
export function esc(t?: string): string;
export function contraste(a: string, b: string): number;
export function colores(color?: string): { marca: string; encima: string; texto: string };
export interface OpcionesDeWeb {
  estilo?: string;
  color?: string;
  dibujo?: string;
  estilos?: string;
  boceto?: string;
  /** La dirección de la web publicada (https://…), para la foto de WhatsApp y los datos de Google. */
  web?: string;
  /** Las páginas legales que tiene: su carpeta y su nombre. */
  legales?: [string, string][];
}
export function pagina(datos: DatosDeWeb, opciones?: OpcionesDeWeb): string;
export function paginaLegal(datos: DatosDeWeb, titulo: string, contenido: string, opciones?: OpcionesDeWeb): string;
