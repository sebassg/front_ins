import type { Rol } from '../api/tipos';

export interface DestinoMenu {
  ruta: string;
  etiqueta: string;
  icono: string;
  /** Historia que implementa la sección; sin ella, es una sección pendiente. */
  historia?: string;
  /** Vive en la pantalla «Más» y no en la «Navegación inferior». */
  enMas?: boolean;
}

/**
 * Destinos de cada rol (HU27-E1): cada persona ve solo las funciones de su
 * rol; lo prohibido no se muestra en gris, directamente no está. Esta lista es
 * también la de rutas permitidas por rol (ver `SeccionPendientePage`).
 *
 * La «Navegación inferior» (Figma 10:81) lleva de tres a cuatro destinos; lo
 * que no cabe va en «Más» (`enMas`). El administrativo reúne coordinación y
 * rectoría (D-04), así que su barra es Estudiantes · Cuentas · Incidentes · Más
 * (Figma 38:15) y Grupos, Excepciones, Restricciones y Bitácora se abren desde
 * «Más» (D-29).
 *
 * Cada destino pendiente cita la historia que lo abre, no su épica, porque el
 * rótulo se renderiza: `/hora-salida` es HU23 (de EP05, hora de salida).
 * Estudiantes, Cuentas, Grupos y Mi grupo no llevan `historia` porque ya
 * están construidas (HU01 a HU03; HU28 y HU29; HU36 a HU38 y HU32; HU37-E3),
 * igual que Hora salida (HU23), Mi pase (HU04), Autorizar (HU05) y Escanear
 * (HU06).
 */
export const MENU_POR_ROL: Record<Rol, DestinoMenu[]> = {
  ACUDIENTE: [
    { ruta: '/', etiqueta: 'Inicio', icono: '⌂' },
    { ruta: '/pase', etiqueta: 'Mi pase', icono: '◫' },
    { ruta: '/autorizar', etiqueta: 'Autorizar', icono: '✎' },
    { ruta: '/mas', etiqueta: 'Más', icono: '☰' },
  ],
  DOCENTE: [
    { ruta: '/', etiqueta: 'Escanear', icono: '⊡' },
    { ruta: '/grupo', etiqueta: 'Mi grupo', icono: '⊞' },
    { ruta: '/hora-salida', etiqueta: 'Hora salida', icono: '◷' },
    { ruta: '/mas', etiqueta: 'Más', icono: '☰' },
  ],
  ADMINISTRATIVO: [
    { ruta: '/estudiantes', etiqueta: 'Estudiantes', icono: '⊞' },
    { ruta: '/cuentas', etiqueta: 'Cuentas', icono: '⊕' },
    { ruta: '/incidentes', etiqueta: 'Incidentes', icono: '⚑', historia: 'HU11' },
    { ruta: '/mas', etiqueta: 'Más', icono: '☰' },
    { ruta: '/grupos', etiqueta: 'Grupos', icono: '▦', enMas: true },
    { ruta: '/excepciones', etiqueta: 'Excepciones', icono: '◇', historia: 'HU14', enMas: true },
    { ruta: '/restricciones', etiqueta: 'Restricciones', icono: '⊘', historia: 'HU08', enMas: true },
    { ruta: '/bitacora', etiqueta: 'Bitácora', icono: '≡', historia: 'HU22', enMas: true },
  ],
};

/** Lo que va en la «Navegación inferior». */
export function destinosBarra(rol: Rol): DestinoMenu[] {
  return MENU_POR_ROL[rol].filter((d) => !d.enMas);
}

/** Lo que se abre desde «Más». */
export function destinosMas(rol: Rol): DestinoMenu[] {
  return MENU_POR_ROL[rol].filter((d) => d.enMas);
}
