import { Navigate, useLocation } from 'react-router';
import { useAuth } from '../auth/auth-context';
import { InicioAcudiente } from './acudiente/InicioAcudiente';
import { EscanearPage } from './porteria/EscanearPage';

/**
 * «Entrada según rol» (Figma 35:608 / 35:643; HU12-E1, HU27-E1): cada rol
 * aterriza en lo que hace a diario. El acudiente, en la salida de hoy y su
 * pase; la docente, en el escáner de la portería (HU06); el personal
 * administrativo, en Estudiantes (EP01).
 */
export function InicioPage() {
  const { usuario } = useAuth();
  const { state } = useLocation();
  if (!usuario) return null;
  switch (usuario.rol) {
    case 'ACUDIENTE':
      return <InicioAcudiente />;
    case 'DOCENTE':
      return <EscanearPage />;
    case 'ADMINISTRATIVO':
      // El estado viaja con la redirección: si llegó aquí por una denegación
      // (HU27-E2), el aviso tiene que verse también en Estudiantes.
      return <Navigate to="/estudiantes" replace state={state} />;
  }
}
