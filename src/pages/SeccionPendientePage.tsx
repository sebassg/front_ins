import { Navigate, useLocation } from 'react-router';
import { useAuth } from '../auth/auth-context';
import { MENU_POR_ROL } from '../auth/menu-por-rol';
import { useEncabezado } from '../components/encabezado';

/** Secciones del menú cuyas historias aún no están en el backend. */
export function SeccionPendientePage() {
  const { usuario } = useAuth();
  const { pathname } = useLocation();
  const destino = usuario && MENU_POR_ROL[usuario.rol].find((d) => d.ruta === pathname);
  // Lo que se abre desde «Más» vuelve a «Más».
  useEncabezado({ volverA: destino?.enMas ? '/mas' : undefined });
  // HU27-E2: una ruta que no está en el menú del rol se niega con su mensaje
  // y devuelve a la pantalla de entrada.
  if (!destino) return <Navigate to="/" replace state={{ accesoDenegado: true }} />;

  return (
    <section className="tarjeta">
      <h1 className="t-h3">{destino.etiqueta}</h1>
      <p className="t-pequeno t-suave">Esta sección llega con {destino.historia}.</p>
    </section>
  );
}
