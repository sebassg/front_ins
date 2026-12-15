import { Link } from 'react-router';
import { useAuth } from '../../auth/auth-context';
import { Alerta } from '../../components/Alerta';
import { Avatar } from '../../components/Avatar';
import { Cargando } from '../../components/Cargando';
import { iniciales } from '../../estudiantes/formato';
import { nombreDe } from '../../grupos/etiquetas';
import { horaDe } from '../../pases/formato';
import { usePasesDeHoy } from '../../pases/usePasesDeHoy';
import { SinEstudiantes } from './MiPasePage';

/** «Inicio del acudiente» (F2): a un toque del pase de hoy. */
export function InicioAcudiente() {
  const { usuario } = useAuth();
  const pases = usePasesDeHoy();
  return (
    <>
      <h1 className="t-h1">Hola, {usuario?.nombres}</h1>
      {pases.isPending ? (
        <Cargando />
      ) : !pases.data ? (
        <Alerta nivel="advertencia" titulo={pases.error.message} />
      ) : pases.data.length === 0 ? (
        <SinEstudiantes />
      ) : (
        <>
          {pases.data.map(({ estudiante, vigencia, entrega }) => (
            <section key={estudiante.uuid} className="tarjeta tarjeta--destacada" aria-label={nombreDe(estudiante)}>
              <div className="tarjeta__fila">
                <Avatar iniciales={iniciales(estudiante.nombres, estudiante.apellidos)} tipo="accion" />
                <div>
                  <p className="tarjeta__titulo">{nombreDe(estudiante)}</p>
                  <p className="t-pequeno t-suave">{estudiante.grupo ?? 'Sin grupo'}</p>
                </div>
              </div>
              <p className="salida-hoy">
                <span className="t-etiqueta etiqueta-tinta">{entrega ? 'SALIÓ HOY' : 'SALIDA HOY'}</span>
                <b>{entrega ? horaDe(entrega.momento) : (vigencia?.horaSalida ?? 'Sin clase')}</b>
              </p>
            </section>
          ))}
          <Link className="boton boton--primario" to="/pase">
            ◫ Ver mi pase de hoy
          </Link>
          <Link className="menu-fila" to="/autorizar/nueva">
            <span className="menu-fila__icono" aria-hidden="true">
              ✎
            </span>
            <span className="menu-fila__info">
              <span className="menu-fila__titulo">Autorizar a un tercero</span>
              <span className="menu-fila__detalle">Para que otra persona recoja a tu estudiante</span>
            </span>
            <span className="tarjeta__chevron" aria-hidden="true">
              ›
            </span>
          </Link>
        </>
      )}
    </>
  );
}
