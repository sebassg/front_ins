import { Navigate, Outlet } from 'react-router';
import type { Rol } from '../api/tipos';
import { useAuth } from './auth-context';

/**
 * HU27-E2: una función de otro rol no existe para esa persona. Si llega por
 * un enlace escrito a mano, vuelve a la entrada con «No tiene permisos para
 * esta función», como en `SeccionPendientePage`. El backend la rechaza igual (403).
 */
export function RutaPorRol({ roles }: { roles: Rol[] }) {
  const { usuario } = useAuth();
  if (!usuario || !roles.includes(usuario.rol)) return <Navigate to="/" replace state={{ accesoDenegado: true }} />;
  return <Outlet />;
}
