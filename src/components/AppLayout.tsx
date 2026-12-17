import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth/auth-context';
import { destinosBarra, destinosMas } from '../auth/menu-por-rol';
import { MENSAJE_SIN_PERMISO } from '../api/client';
import { Alerta } from './Alerta';
import { EncabezadoContexto, type Encabezado } from './encabezado';

/**
 * Marco de la app con sesión (Figma 35:608 / 35:643): «Barra superior» y
 * «Navegación inferior» según el rol. Cada pantalla puede cambiar el título,
 * el destino de «←» y ocultar la navegación con `useEncabezado`.
 */
export function AppLayout() {
  const { usuario } = useAuth();
  const ubicacion = useLocation();
  const navegar = useNavigate();
  const [encabezado, setEncabezado] = useState<Encabezado | null>(null);
  if (!usuario) return null;
  const menu = destinosBarra(usuario.rol);
  // Las secciones que se abren desde «Más» dejan «Más» marcado en la barra.
  const enSeccionDeMas = destinosMas(usuario.rol).some(
    (d) => ubicacion.pathname === d.ruta || ubicacion.pathname.startsWith(`${d.ruta}/`),
  );
  const enInicio = ubicacion.pathname === '/';
  const accesoDenegado =
    (ubicacion.state as { accesoDenegado?: boolean } | null)?.accesoDenegado === true;
  // En el inicio no hay a dónde volver: el botón solo aparece en las secciones.
  const volverA = encabezado?.volverA ?? (enInicio ? undefined : '/');
  const persona = `${usuario.nombres} ${usuario.apellidos}`;
  const titulo = encabezado?.titulo ?? persona;

  return (
    <EncabezadoContexto value={setEncabezado}>
      <div className="app">
        <header className="barra">
          {volverA && (
            <button
              type="button"
              className="barra__atras"
              onClick={() => navegar(volverA)}
              aria-label="Volver"
            >
              ←
            </button>
          )}
          <div className="barra__textos">
            <p className="barra__titulo t-h3">{titulo}</p>
            {/* HU27-E1: en las pantallas principales, quién inició sesión. */}
            {!volverA && titulo !== persona && <p className="barra__persona t-pequeno">{persona}</p>}
          </div>
        </header>
        <main className={`app__cuerpo${encabezado?.pleno ? ' app__cuerpo--pleno' : ''}`}>
          {accesoDenegado && <Alerta nivel="critica" titulo={MENSAJE_SIN_PERMISO} />}
          <Outlet />
        </main>
        {!encabezado?.sinNavegacion && (
          <nav className="navegacion" aria-label="Menú principal">
            {menu.map((destino) => (
              <NavLink
                key={destino.ruta}
                to={destino.ruta}
                end={destino.ruta === '/'}
                className={
                  destino.ruta === '/mas' && enSeccionDeMas
                    ? 'navegacion__item navegacion__item--activo'
                    : 'navegacion__item'
                }
              >
                <span className="navegacion__icono" aria-hidden="true">
                  {destino.icono}
                </span>
                <span className="t-etiqueta">{destino.etiqueta}</span>
              </NavLink>
            ))}
          </nav>
        )}
      </div>
    </EncabezadoContexto>
  );
}
