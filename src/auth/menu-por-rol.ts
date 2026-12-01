import type { Rol } from '../api/tipos';

export interface DestinoMenu {
  ruta: string;
  etiqueta: string;
  icono: string;
  /** Historia que implementa la sección; sin ella, es una sección pendiente. */
  historia?: string;
}

/**
 * «Navegación inferior» (Figma 10:81): un menú por rol, de 4 a 7 destinos.
 * HU27-E1: cada persona ve solo las funciones de su rol; lo prohibido no se
 * muestra en gris, directamente no está.
 *
 * Cada destino pendiente cita la historia que lo abre, no su épica, porque el
 * rótulo se renderiza: `/hora-salida` es HU23 (de EP05, hora de salida) y
 * `/usuarios` es HU29 (de EP06, cuentas del personal).
 *
 * Los tres menús son los de la tabla de HU27-E1, que manda sobre el diseño.
 * El administrativo es el más largo porque coordinación y rectoría son
 * funciones de ese mismo rol (D-04); su pantalla de entrada es Estudiantes.
 * `/usuarios` conserva su ruta y se rotula «Cuentas», como en el backlog.
 */
export const MENU_POR_ROL: Record<Rol, DestinoMenu[]> = {
  ACUDIENTE: [
    { ruta: '/', etiqueta: 'Inicio', icono: '⌂' },
    { ruta: '/pase', etiqueta: 'Mi pase', icono: '◫', historia: 'HU04' },
    { ruta: '/autorizar', etiqueta: 'Autorizar', icono: '✎', historia: 'HU05' },
    { ruta: '/mas', etiqueta: 'Más', icono: '☰' },
  ],
  DOCENTE: [
    { ruta: '/', etiqueta: 'Escanear', icono: '⊡', historia: 'HU06' },
    { ruta: '/grupo', etiqueta: 'Mi grupo', icono: '⊞', historia: 'HU06' },
    { ruta: '/hora-salida', etiqueta: 'Hora salida', icono: '◷', historia: 'HU23' },
    { ruta: '/mas', etiqueta: 'Más', icono: '☰' },
  ],
  ADMINISTRATIVO: [
    { ruta: '/', etiqueta: 'Estudiantes', icono: '⊞', historia: 'HU02' },
    { ruta: '/usuarios', etiqueta: 'Cuentas', icono: '◉', historia: 'HU29' },
    { ruta: '/incidentes', etiqueta: 'Incidentes', icono: '▲', historia: 'HU11' },
    { ruta: '/excepciones', etiqueta: 'Excepciones', icono: '◇', historia: 'HU14' },
    { ruta: '/restricciones', etiqueta: 'Restricciones', icono: '⊘', historia: 'HU08' },
    { ruta: '/bitacora', etiqueta: 'Bitácora', icono: '≡', historia: 'HU22' },
    { ruta: '/mas', etiqueta: 'Más', icono: '☰' },
  ],
};
