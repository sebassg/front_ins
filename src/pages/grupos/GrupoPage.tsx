import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { Alerta } from '../../components/Alerta';
import { Cargando } from '../../components/Cargando';
import { HistorialCambios } from '../../components/HistorialCambios';
import { ProximosCambios } from '../../components/ProximosCambios';
import { ResumenHorario } from '../../components/ResumenHorario';
import { useEncabezado } from '../../components/encabezado';
import { asientoDelGrupo, nombreDe } from '../../grupos/etiquetas';
import { fechaCorta } from '../../grupos/horario';
import { useDocentes } from '../../grupos/useDocentes';
import { useGrupo } from './useGrupo';

/** Lo que el detalle muestra al volver de una edición. */
export interface EstadoGrupoEditado {
  aviso: string;
}

function Dato({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div className="dato">
      <dt>{etiqueta}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/**
 * Detalle de un grupo (HU37-E2): titular, estudiantes activos, horario
 * semanal, el horario que rige desde mañana si se cambió (HU38-E2), los
 * próximos cambios puntuales (HU23) y el historial (HU38-E3). Sin titular, lo dice arriba y ofrece asignarla (HU32-E1).
 */
export function GrupoPage() {
  const { id, grupo } = useGrupo();
  const aviso = (useLocation().state as EstadoGrupoEditado | null)?.aviso;
  const docentes = useDocentes();
  useEncabezado({ titulo: grupo.data?.nombre ?? 'Grupo', volverA: '/grupos' });

  if (grupo.isPending) return <Cargando />;
  if (!grupo.data) {
    return (
      <>
        <Alerta nivel="advertencia" titulo={grupo.error.message}>
          Búscalo de nuevo en el listado.
        </Alerta>
        <Link className="boton boton--secundario" to="/grupos">
          Volver a Grupos
        </Link>
      </>
    );
  }

  const g = grupo.data;
  const nombres = new Map((docentes.data ?? []).map((d) => [d.uuid, nombreDe(d)]));

  return (
    <>
      {aviso && <Alerta nivel="exito" titulo={aviso} />}
      {!g.docente && (
        <Alerta nivel="advertencia" titulo="Sin docente titular">
          Nadie recibe los avisos de este grupo como titular. El personal administrativo igual puede
          cambiar la hora de unos días.
        </Alerta>
      )}

      <section className="tarjeta ficha" aria-label="Grupo">
        <dl className="lista-datos">
          <Dato etiqueta="Docente titular">{g.docente ? nombreDe(g.docente) : '—'}</Dato>
          <Dato etiqueta="Estudiantes">
            {g.estudiantes === 1 ? '1 activo' : `${g.estudiantes} activos`}
          </Dato>
        </dl>
        <Link className="boton boton--secundario" to={`/grupos/${id}/titular`}>
          {g.docente ? 'Cambiar docente titular' : 'Asignar docente titular'}
        </Link>
      </section>

      <ResumenHorario horario={g.horario} titulo="Horario semanal · hora de salida" />
      {g.horarioProgramado && (
        <ResumenHorario
          horario={g.horarioProgramado.horario}
          titulo={`Desde el ${fechaCorta(g.horarioProgramado.vigenteDesde)}`}
        />
      )}
      <ProximosCambios cambios={g.proximosCambios} />
      <Link className="boton boton--secundario" to={`/grupos/${id}/cambiar-hora`}>
        ◷ Cambiar la hora de unos días
      </Link>
      <Link className="boton boton--terciario" to={`/grupos/${id}/horario`}>
        Cambiar el horario semanal
      </Link>

      {g.listaEstudiantes.length > 0 && (
        <details className="tarjeta">
          <summary className="t-pequeno">
            Ver {g.listaEstudiantes.length === 1 ? 'el estudiante' : `los ${g.listaEstudiantes.length} estudiantes`}
          </summary>
          <ul className="lista-nombres">
            {g.listaEstudiantes.map((e) => (
              <li key={e.uuid}>
                <Link to={`/estudiantes/${e.uuid}`}>{nombreDe(e)}</Link>
              </li>
            ))}
          </ul>
        </details>
      )}

      <HistorialCambios
        titulo="HISTORIAL DEL GRUPO"
        asientos={g.historial.map((c) => asientoDelGrupo(c, nombres))}
      />

      <div className="espaciador" />
      <Link className="boton boton--secundario" to={`/grupos/${id}/editar`}>
        ✎ Cambiar el nombre
      </Link>
    </>
  );
}
