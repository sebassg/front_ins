import { useQuery } from '@tanstack/react-query';
import { Link, useLocation } from 'react-router';
import { gruposApi } from '../../api/grupos';
import { Alerta } from '../../components/Alerta';
import { BadgeEstado } from '../../components/BadgeEstado';
import { Cargando } from '../../components/Cargando';
import { FilaEstudiante } from '../../components/FilaEstudiante';
import { useEncabezado } from '../../components/encabezado';
import { nombreDe } from '../../grupos/etiquetas';

/** Lo que el listado muestra al llegar desde la creación (F6 paso 7). */
export interface EstadoGrupoCreado {
  creado: { id: string; nombre: string };
}

const iniciales = (nombre: string) =>
  nombre
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');

/** «Grupos» (F6 pasos 2 y 7; HU37-E1): horario resumido, titular y estudiantes activos. */
export function GruposPage() {
  useEncabezado({ titulo: 'Grupos', volverA: '/mas', pleno: true });
  const creado = (useLocation().state as EstadoGrupoCreado | null)?.creado;
  const grupos = useQuery({ queryKey: ['grupos'], queryFn: ({ signal }) => gruposApi.listar(signal) });

  return (
    <>
      {creado && (
        <div className="lista__vacia">
          <Alerta nivel="exito" titulo={`${creado.nombre} creado`}>
            Ya aparece al registrar estudiantes.{' '}
            <Link to="/estudiantes/nuevo">Registrar un estudiante</Link>
          </Alerta>
        </div>
      )}
      {grupos.isPending && <Cargando />}
      {grupos.isError && (
        <div className="lista__vacia">
          <Alerta nivel="advertencia" titulo={grupos.error.message} />
        </div>
      )}
      {grupos.isSuccess && grupos.data.length === 0 && (
        <p className="lista__vacia t-pequeno t-suave">Aún no hay grupos. Crea el primero.</p>
      )}
      {grupos.data && grupos.data.length > 0 && (
        <ul className="lista" aria-label="Grupos">
          {grupos.data.map((g) => (
            <li key={g.id}>
              <FilaEstudiante
                a={`/grupos/${g.id}`}
                iniciales={iniciales(g.nombre)}
                nombre={g.nombre}
                detalle={`${g.horarioResumido} · ${g.docente ? nombreDe(g.docente) : 'Sin docente titular'} · ${
                  g.estudiantes === 1 ? '1 estudiante' : `${g.estudiantes} estudiantes`
                }`}
                badge={
                  creado?.id === g.id ? (
                    <BadgeEstado estado="vigente" texto="Nuevo" />
                  ) : g.docente ? null : (
                    <BadgeEstado estado="pendiente" texto="Sin titular" />
                  )
                }
              />
            </li>
          ))}
        </ul>
      )}

      <div className="espaciador" />
      <div className="accion-pie">
        <Link className="boton boton--primario" to="/grupos/nuevo">
          ⊕ Nuevo grupo
        </Link>
      </div>
    </>
  );
}
