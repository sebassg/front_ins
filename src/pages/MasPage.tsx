import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { authApi } from '../api/auth';
import { NOMBRE_ROL } from '../api/tipos';
import { useAuth } from '../auth/auth-context';
import { destinosMas } from '../auth/menu-por-rol';
import { Alerta } from '../components/Alerta';
import { Cargando } from '../components/Cargando';
import { useEncabezado } from '../components/encabezado';

/**
 * «Más» (Figma 03-grupos, «Más → Grupos»): una lista de borde a borde con
 * «Mi cuenta» —el perfil de GET usuarios/yo (HU27-E6)—, las secciones del rol
 * que no caben en la «Navegación inferior» y el cierre de sesión en el
 * dispositivo (HU33-E6).
 */
export function MasPage() {
  const { usuario, cerrarSesion } = useAuth();
  const perfil = useQuery({ queryKey: ['perfil'], queryFn: authApi.perfil });
  useEncabezado({ titulo: 'Más', volverA: '', pleno: true });
  if (!usuario) return null;

  return (
    <ul className="menu-lista" aria-label="Más opciones">
      <li>
        <details className="menu-cuenta">
          <summary className="menu-fila">
            <span className="menu-fila__icono" aria-hidden="true">
              ◉
            </span>
            <span className="menu-fila__info">
              <span className="menu-fila__titulo">Mi cuenta</span>
              <span className="menu-fila__detalle">
                {usuario.nombres} {usuario.apellidos} · {NOMBRE_ROL[usuario.rol]}
              </span>
            </span>
          </summary>
          <div className="menu-cuenta__datos">
            {perfil.isPending && <Cargando />}
            {perfil.isError && <Alerta nivel="advertencia" titulo={perfil.error.message} />}
            {perfil.data && (
              <dl className="datos">
                <dt>Documento</dt>
                <dd>
                  {perfil.data.tipoDocumento} {perfil.data.numeroDocumento}
                </dd>
                {perfil.data.correo && (
                  <>
                    <dt>Correo</dt>
                    <dd>{perfil.data.correo}</dd>
                  </>
                )}
              </dl>
            )}
          </div>
        </details>
      </li>
      {destinosMas(usuario.rol).map((destino) => (
        <li key={destino.ruta}>
          <Link to={destino.ruta} className="menu-fila">
            <span className="menu-fila__icono" aria-hidden="true">
              {destino.icono}
            </span>
            <span className="menu-fila__info">
              <span className="menu-fila__titulo">{destino.etiqueta}</span>
              {destino.historia && (
                <span className="menu-fila__detalle">Llega con {destino.historia}</span>
              )}
            </span>
          </Link>
        </li>
      ))}
      <li>
        <button className="menu-fila" type="button" onClick={() => void cerrarSesion()}>
          <span className="menu-fila__icono" aria-hidden="true">
            ⎋
          </span>
          <span className="menu-fila__info">
            <span className="menu-fila__titulo">Cerrar sesión</span>
          </span>
        </button>
      </li>
    </ul>
  );
}
