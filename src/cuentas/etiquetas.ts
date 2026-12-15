import type { EstadoUsuario, FiltrosCuentas, Rol } from '../api/tipos';
import type { VarianteBadge } from '../components/BadgeEstado';

/** Cómo se nombra el rol en el listado y en la ficha (flujo F8). */
export function rolDeCuenta(rol: Rol): string {
  return rol === 'DOCENTE' ? 'Docente' : rol === 'ADMINISTRATIVO' ? 'Personal administrativo' : 'Acudiente';
}

/** «Badge de estado» de una cuenta: activa, sin activar (HU33) o desactivada (HU31). */
export function badgeCuenta(estado: EstadoUsuario): { estado: VarianteBadge; texto: string } {
  if (estado === 'ACTIVO') return { estado: 'presente', texto: 'Activa' };
  if (estado === 'PENDIENTE_ACTIVACION') return { estado: 'pendiente', texto: 'Sin activar' };
  return { estado: 'usado', texto: 'Desactivada' };
}

/** Opciones de los filtros de «Cuentas» (HU29-E1), con los mismos nombres de la lista. */
export const FILTROS_ROL: Record<Exclude<FiltrosCuentas['rol'], ''>, string> = {
  DOCENTE: rolDeCuenta('DOCENTE'),
  ADMINISTRATIVO: rolDeCuenta('ADMINISTRATIVO'),
};
export const FILTROS_ESTADO: Record<EstadoUsuario, string> = {
  ACTIVO: badgeCuenta('ACTIVO').texto,
  PENDIENTE_ACTIVACION: badgeCuenta('PENDIENTE_ACTIVACION').texto,
  INACTIVO: badgeCuenta('INACTIVO').texto,
};

const ZONA = 'America/Bogota';
const DIA = new Intl.DateTimeFormat('en-CA', { dateStyle: 'short', timeZone: ZONA });
const FECHA = new Intl.DateTimeFormat('es-CO', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: ZONA,
});
const HORA = new Intl.DateTimeFormat('es-CO', {
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
  timeZone: ZONA,
});

/** «hoy, 6:52 a. m.», «ayer, 12:14 p. m.», la fecha con su hora, o «nunca» (HU29-E1). */
export function textoUltimoIngreso(iso: string | null, ahora = new Date()): string {
  if (!iso) return 'nunca';
  const fecha = new Date(iso);
  const dia = DIA.format(fecha);
  // Colombia no cambia de hora: 24 horas antes siempre es el día anterior.
  const ayer = DIA.format(new Date(ahora.getTime() - 24 * 60 * 60_000));
  const cuando = dia === DIA.format(ahora) ? 'hoy' : dia === ayer ? 'ayer' : FECHA.format(fecha);
  return `${cuando}, ${HORA.format(fecha)}`;
}
