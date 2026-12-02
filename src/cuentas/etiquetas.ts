import type { EstadoUsuario, Rol } from '../api/tipos';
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
