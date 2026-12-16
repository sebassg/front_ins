import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { estudiantesApi, POR_PAGINA } from '../../api/estudiantes';
import { gruposApi } from '../../api/grupos';
import { Alerta } from '../../components/Alerta';
import { BadgeEstado } from '../../components/BadgeEstado';
import { Campo } from '../../components/Campo';
import { Cargando } from '../../components/Cargando';
import { Filtro } from '../../components/Filtro';
import { FilaEstudiante } from '../../components/FilaEstudiante';
import { useEncabezado } from '../../components/encabezado';
import { useDiferido } from '../../components/useDiferido';
import { badgeEstudiante } from '../../estudiantes/etiquetas';
import { iniciales } from '../../estudiantes/formato';

/** «Listado» de estudiantes (Figma 49:21, HU02-E1). */
export function EstudiantesPage() {
  useEncabezado({ titulo: 'Estudiantes', volverA: '', pleno: true });
  const [texto, setTexto] = useState('');
  const buscar = useDiferido(texto.trim());
  // El grupo va en la URL, como los filtros de Cuentas: al volver de una ficha sigue puesto.
  const [params, setParams] = useSearchParams();
  const grupoId = params.get('grupo') ?? '';
  const grupos = useQuery({ queryKey: ['grupos'], queryFn: ({ signal }) => gruposApi.listar(signal) });

  const consulta = useInfiniteQuery({
    queryKey: ['estudiantes', { buscar, grupoId }],
    queryFn: ({ pageParam, signal }) => estudiantesApi.buscar({ buscar, grupoId, pagina: pageParam }, signal),
    initialPageParam: 1,
    getNextPageParam: (ultima, paginas) =>
      paginas.length * POR_PAGINA < ultima.total ? paginas.length + 1 : undefined,
  });
  const estudiantes = consulta.data?.pages.flatMap((p) => p.estudiantes) ?? [];
  const total = consulta.data?.pages[0].total ?? 0;

  return (
    <>
      <search className="buscador">
        <Campo
          etiqueta="Buscar por nombre o documento"
          type="search"
          autoComplete="off"
          spellCheck={false}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
        <div className="filtros">
          <Filtro
            etiqueta="Filtrar por grupo"
            todos="Todos los grupos"
            valor={grupoId}
            opciones={Object.fromEntries((grupos.data ?? []).map((g) => [g.id, g.nombre]))}
            alCambiar={(v) => setParams(v ? { grupo: v } : {}, { replace: true })}
          />
        </div>
      </search>

      {consulta.isPending && <Cargando />}
      {consulta.isError && (
        <div className="lista__vacia">
          <Alerta nivel="advertencia" titulo={consulta.error.message} />
        </div>
      )}
      {consulta.isSuccess && estudiantes.length === 0 && (
        <p className="lista__vacia t-pequeno t-suave">
          {buscar
            ? `No hay estudiantes que coincidan con «${buscar}»${grupoId ? ' en ese grupo' : ''}.`
            : grupoId
              ? 'Ese grupo no tiene estudiantes.'
              : 'Aún no hay estudiantes registrados.'}
        </p>
      )}
      {estudiantes.length > 0 && (
        <p className="lista__resumen t-pequeno t-suave" role="status">
          {total} {total === 1 ? 'estudiante' : 'estudiantes'}
          {grupoId && ' en ese grupo'}
        </p>
      )}
      {estudiantes.length > 0 && (
        <ul className="lista" aria-label="Estudiantes">
          {estudiantes.map((e) => (
            <li key={e.uuid}>
              <FilaEstudiante
                a={`/estudiantes/${e.uuid}`}
                iniciales={iniciales(e.nombres, e.apellidos)}
                nombre={`${e.nombres} ${e.apellidos}`}
                detalle={`${e.grupo ?? 'Sin grupo'} · ${e.acudienteTitular ?? 'Sin acudiente titular'}`}
                badge={<BadgeEstado {...badgeEstudiante(e.estado, 'listado')} />}
              />
            </li>
          ))}
        </ul>
      )}
      {consulta.hasNextPage && (
        <div className="lista__mas">
          <button
            type="button"
            className="boton boton--terciario"
            onClick={() => consulta.fetchNextPage()}
            disabled={consulta.isFetchingNextPage}
          >
            {consulta.isFetchingNextPage ? 'Cargando…' : 'Ver más'}
          </button>
        </div>
      )}

      <div className="espaciador" />
      {/* El diseño no trae la entrada al registro: se usa el bloque «Acción» (20:702). */}
      <div className="accion-pie">
        <Link className="boton boton--primario" to="/estudiantes/nuevo">
          Registrar estudiante
        </Link>
      </div>
    </>
  );
}
