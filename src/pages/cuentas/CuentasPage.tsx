import { useInfiniteQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { POR_PAGINA_CUENTAS, usuariosApi } from '../../api/usuarios';
import { Alerta } from '../../components/Alerta';
import { BadgeEstado } from '../../components/BadgeEstado';
import { Campo } from '../../components/Campo';
import { Cargando } from '../../components/Cargando';
import { FilaEstudiante } from '../../components/FilaEstudiante';
import { useEncabezado } from '../../components/encabezado';
import { useDiferido } from '../../components/useDiferido';
import { badgeCuenta, rolDeCuenta } from '../../cuentas/etiquetas';
import { iniciales } from '../../estudiantes/formato';

/** «Cuentas» (flujo F8, pasos 1 y 7; HU29-E1): el personal con acceso al sistema. */
export function CuentasPage() {
  useEncabezado({ titulo: 'Cuentas', volverA: '', pleno: true });
  const [texto, setTexto] = useState('');
  const buscar = useDiferido(texto.trim());

  const consulta = useInfiniteQuery({
    queryKey: ['cuentas', buscar],
    queryFn: ({ pageParam, signal }) => usuariosApi.buscar({ buscar, pagina: pageParam }, signal),
    initialPageParam: 1,
    getNextPageParam: (ultima, paginas) =>
      paginas.length * POR_PAGINA_CUENTAS < ultima.total ? paginas.length + 1 : undefined,
  });
  const cuentas = consulta.data?.pages.flatMap((p) => p.usuarios) ?? [];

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
      </search>

      {consulta.isPending && <Cargando />}
      {consulta.isError && (
        <div className="lista__vacia">
          <Alerta nivel="advertencia" titulo={consulta.error.message} />
        </div>
      )}
      {consulta.isSuccess && cuentas.length === 0 && (
        <p className="lista__vacia t-pequeno t-suave">
          {buscar ? `No hay cuentas que coincidan con «${buscar}».` : 'Aún no hay cuentas del personal.'}
        </p>
      )}
      {cuentas.length > 0 && (
        <ul className="lista" aria-label="Cuentas del personal">
          {cuentas.map((c) => (
            <li key={c.uuid}>
              <FilaEstudiante
                a={`/cuentas/${c.uuid}`}
                iniciales={iniciales(c.nombres, c.apellidos)}
                nombre={`${c.nombres} ${c.apellidos}`}
                detalle={rolDeCuenta(c.rol)}
                badge={<BadgeEstado {...badgeCuenta(c.estado)} />}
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
      <div className="accion-pie">
        <Link className="boton boton--primario" to="/cuentas/nueva">
          ⊕ Nueva cuenta
        </Link>
      </div>
    </>
  );
}
