import { Navigate, useLocation } from 'react-router';
import { NOMBRE_ROL } from '../api/tipos';
import { useAuth } from '../auth/auth-context';
import { MENU_POR_ROL } from '../auth/menu-por-rol';

/**
 * «Entrada según rol» (Figma 35:608 / 35:643). La tarjeta de «Salida de hoy»
 * y las acciones del diseño dependen de historias que el backend aún no
 * expone; por ahora la entrada confirma quién ingresó y con qué rol —el
 * aterrizaje tras el acceso, HU12-E1 para el acudiente y HU27-E1 para el
 * personal— y muestra el menú de ese rol (HU27-E1). El perfil que devuelve la
 * API se consulta en «Más» (HU27-E6), no aquí.
 */
export function InicioPage() {
  const { usuario } = useAuth();
  const { state } = useLocation();
  if (!usuario) return null;
  // El personal administrativo entra directo a su función principal (EP01).
  // El estado viaja con la redirección: si llegó aquí por una denegación
  // (HU27-E2), el aviso tiene que verse también en Estudiantes.
  if (usuario.rol === 'ADMINISTRATIVO') return <Navigate to="/estudiantes" replace state={state} />;
  const secciones = MENU_POR_ROL[usuario.rol].filter((d) => d.ruta !== '/' && d.historia);

  return (
    <>
      <section className="tarjeta tarjeta--destacada">
        <p className="t-etiqueta etiqueta-tinta">
          {NOMBRE_ROL[usuario.rol]} · I.E. Esteban Ochoa
        </p>
        <h1 className="t-h1">Hola, {usuario.nombres}</h1>
        <p className="t-pequeno t-suave">
          Ingresaste como {NOMBRE_ROL[usuario.rol].toLowerCase()}. Tu menú muestra solo las
          funciones de tu rol.
        </p>
      </section>
      {secciones.map((s) => (
        <section key={s.ruta} className="tarjeta">
          <p className="tarjeta__titulo">{s.etiqueta}</p>
          <p className="t-pequeno t-suave">Disponible con {s.historia}.</p>
        </section>
      ))}
    </>
  );
}
