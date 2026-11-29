import type { Rol } from '../api/tipos';

export interface DestinoMenu {
  ruta: string;
  etiqueta: string;
  icono: string;
  /** Historia que implementa la sección; sin ella, es una sección pendiente. */
  historia?: string;
}

/**
 * «Navegación inferior» (Figma 10:81): un menú por rol, de 3 a 4 destinos.
 * HU12-E1: cada persona ve solo las funciones de su rol; lo prohibido no se
 * muestra en gris, directamente no está.
 *
 * Los tres salen del diseño: ADMINISTRATIVO es el quinto menú de
 * `design/src/body/c-nav.html` y la variante 38:15 del set «Navegación inferior».
 * Lo que ocurre es que los tres difieren: aquí hay 3 destinos (Inicio · Usuarios ·
 * Más), el diseño da otros 3 (Estudiantes · Cuentas · Más) y HU12-E1 pide 7. Esa
 * discrepancia está abierta; ver los ítems A-2 y X-2 del plan de correcciones.
 */
export const MENU_POR_ROL: Record<Rol, DestinoMenu[]> = {
  ACUDIENTE: [
    { ruta: '/', etiqueta: 'Inicio', icono: '⌂' },
    { ruta: '/pase', etiqueta: 'Mi pase', icono: '◫', historia: 'HU02' },
    { ruta: '/autorizar', etiqueta: 'Autorizar', icono: '✎', historia: 'HU03' },
    { ruta: '/mas', etiqueta: 'Más', icono: '☰' },
  ],
  DOCENTE: [
    { ruta: '/', etiqueta: 'Escanear', icono: '⊡', historia: 'HU04' },
    { ruta: '/grupo', etiqueta: 'Mi grupo', icono: '⊞', historia: 'HU04' },
    { ruta: '/hora-salida', etiqueta: 'Hora salida', icono: '◷', historia: 'HU11' },
    { ruta: '/mas', etiqueta: 'Más', icono: '☰' },
  ],
  ADMINISTRATIVO: [
    { ruta: '/', etiqueta: 'Inicio', icono: '⌂' },
    { ruta: '/usuarios', etiqueta: 'Usuarios', icono: '⊞', historia: 'HU13' },
    { ruta: '/mas', etiqueta: 'Más', icono: '☰' },
  ],
};
