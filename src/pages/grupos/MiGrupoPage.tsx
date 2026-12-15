import { useQueries, useQuery } from '@tanstack/react-query';
import { gruposApi } from '../../api/grupos';
import type { GrupoDetalle } from '../../api/tipos';
import { Alerta } from '../../components/Alerta';
import { Cargando } from '../../components/Cargando';
import { ResumenHorario } from '../../components/ResumenHorario';
import { useEncabezado } from '../../components/encabezado';
import { nombreDe } from '../../grupos/etiquetas';
import { DIAS, diaDeHoy, fechaCorta, horaDelDia } from '../../grupos/horario';

/**
 * «Mi grupo» de la docente (HU37-E3): su grupo en modo lectura, con el
 * horario semanal y sus estudiantes. El horario semanal lo define la
 * institución; la docente solo ve los grupos de los que es titular (HU37-E4).
 */
export function MiGrupoPage() {
  useEncabezado({ titulo: 'Mi grupo', volverA: '' });
  const grupos = useQuery({ queryKey: ['grupos'], queryFn: ({ signal }) => gruposApi.listar(signal) });
  const detalles = useQueries({
    queries: (grupos.data ?? []).map((g) => ({
      queryKey: ['grupo', g.id],
      queryFn: ({ signal }: { signal: AbortSignal }) => gruposApi.detalle(g.id, signal),
    })),
  });

  if (grupos.isPending) return <Cargando />;
  if (grupos.isError) return <Alerta nivel="advertencia" titulo={grupos.error.message} />;
  if (grupos.data.length === 0) {
    return (
      <Alerta nivel="info" titulo="Aún no tienes un grupo asignado">
        El personal administrativo asigna la docente titular de cada grupo.
      </Alerta>
    );
  }

  return (
    <>
      {detalles.map((d, i) =>
        d.data ? (
          <Grupo key={d.data.id} grupo={d.data} />
        ) : d.isError ? (
          <Alerta key={i} nivel="advertencia" titulo={d.error.message} />
        ) : (
          <Cargando key={i} />
        ),
      )}
    </>
  );
}

function Grupo({ grupo }: { grupo: GrupoDetalle }) {
  const hoy = diaDeHoy();
  const hora = horaDelDia(grupo.horario, hoy);
  const nombreHoy = DIAS[hoy - 1]?.nombre ?? 'domingo';
  return (
    <>
      <section className="tarjeta" aria-label={grupo.nombre}>
        <h1 className="tarjeta__titulo">{grupo.nombre}</h1>
        <p className="t-pequeno t-suave">
          {grupo.estudiantes === 1 ? '1 estudiante' : `${grupo.estudiantes} estudiantes`}
        </p>
      </section>
      <ResumenHorario horario={grupo.horario} titulo="Hora de salida" resaltar={hoy} />
      <Alerta nivel="info" titulo={hora ? `Hoy, ${nombreHoy}, salen a las ${hora}` : `Hoy, ${nombreHoy}, no hay clase`}>
        El horario semanal lo define la institución. Un cambio para un día puntual lo registras en Hora salida.
      </Alerta>
      {grupo.horarioProgramado && (
        <ResumenHorario
          horario={grupo.horarioProgramado.horario}
          titulo={`Desde el ${fechaCorta(grupo.horarioProgramado.vigenteDesde)}`}
        />
      )}
      {grupo.listaEstudiantes.length > 0 && (
        <section className="tarjeta" aria-label="Estudiantes">
          <h2 className="t-etiqueta t-sutil">ESTUDIANTES</h2>
          <ul className="lista-nombres">
            {grupo.listaEstudiantes.map((e) => (
              <li key={e.uuid}>{nombreDe(e)}</li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
