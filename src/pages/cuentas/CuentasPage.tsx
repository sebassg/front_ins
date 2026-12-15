import { useInfiniteQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import type { FiltrosCuentas } from '../../api/tipos';
import { POR_PAGINA_CUENTAS, usuariosApi } from '../../api/usuarios';
import { Alerta } from '../../components/Alerta';
import { BadgeEstado } from '../../components/BadgeEstado';
import { Campo } from '../../components/Campo';
import { Cargando } from '../../components/Cargando';
import { FilaEstudiante } from '../../components/FilaEstudiante';
import { useEncabezado } from '../../components/encabezado';
import { useDiferido } from '../../components/useDiferido';
import {
  badgeCuenta,
  FILTROS_ESTADO,
  FILTROS_ROL,
  rolDeCuenta,
  textoUltimoIngreso,
} from '../../cuentas/etiquetas';
import { formatearDocumento, iniciales } from '../../estudiantes/formato';

/** Un filtro de la URL, o «todos» si falta o no es una de sus opciones. */
function opcion<T extends string>(valor: string | null, opciones: Record<T, string>): T | '' {
  return valor !== null && Object.hasOwn(opciones, valor) ? (valor as T) : '';
}

function Filtro({
  etiqueta,
  todos,
  valor,
  opciones,
  alCambiar,
}: {
  etiqueta: string;
  todos: string;
  valor: string;
  opciones: Record<string, string>;
  alCambiar: (valor: string) => void;
}) {
  return (
    <span className={`filtro${valor ? ' filtro--activo' : ''}`}>
      <select aria-label={etiqueta} value={valor} onChange={(e) => alCambiar(e.target.value)}>
        <option value="">{todos}</option>
        {Object.entries(opciones).map(([clave, texto]) => (
          <option key={clave} value={clave}>
            {texto}
          </option>
        ))}
      </select>
    </span>
  );
}

/** «Cuentas» (flujo F8, pasos 1 y 7; HU29-E1): el personal con acceso al sistema. */
export function CuentasPage() {
  useEncabezado({ titulo: 'Cuentas', volverA: '', pleno: true });
  const [texto, setTexto] = useState('');
  const buscar = useDiferido(texto.trim());
  // Los filtros van en la URL: al volver de una ficha con «atrás» siguen puestos.
  const [params, setParams] = useSearchParams();
  const rol: FiltrosCuentas['rol'] = opcion(params.get('rol'), FILTROS_ROL);
  const estado: FiltrosCuentas['estado'] = opcion(params.get('estado'), FILTROS_ESTADO);
  const filtrar = (clave: 'rol' | 'estado', valor: string) =>
    setParams(
      (previos) => {
        const nuevos = new URLSearchParams(previos);
        if (valor) nuevos.set(clave, valor);
        else nuevos.delete(clave);
        return nuevos;
      },
      { replace: true },
    );

  const consulta = useInfiniteQuery({
    queryKey: ['cuentas', { buscar, rol, estado }],
    queryFn: ({ pageParam, signal }) =>
      usuariosApi.buscar({ buscar, rol, estado, pagina: pageParam }, signal),
    initialPageParam: 1,
    getNextPageParam: (ultima, paginas) =>
      paginas.length * POR_PAGINA_CUENTAS < ultima.total ? paginas.length + 1 : undefined,
  });
  const cuentas = consulta.data?.pages.flatMap((p) => p.usuarios) ?? [];
  const total = consulta.data?.pages[0].total ?? 0;
  const filtrada = Boolean(rol || estado);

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
            etiqueta="Filtrar por rol"
            todos="Todos los roles"
            valor={rol}
            opciones={FILTROS_ROL}
            alCambiar={(v) => filtrar('rol', v)}
          />
          <Filtro
            etiqueta="Filtrar por estado"
            todos="Todos los estados"
            valor={estado}
            opciones={FILTROS_ESTADO}
            alCambiar={(v) => filtrar('estado', v)}
          />
        </div>
      </search>

      {consulta.isPending && <Cargando />}
      {consulta.isError && (
        <div className="lista__vacia">
          <Alerta nivel="advertencia" titulo={consulta.error.message} />
        </div>
      )}
      {consulta.isSuccess && cuentas.length === 0 && (
        <p className="lista__vacia t-pequeno t-suave">
          {buscar
            ? `No hay cuentas que coincidan con «${buscar}»${filtrada ? ' y esos filtros' : ''}.`
            : filtrada
              ? 'No hay cuentas con esos filtros.'
              : 'Aún no hay cuentas del personal.'}
        </p>
      )}
      {cuentas.length > 0 && (
        <p className="lista__resumen t-pequeno t-suave" role="status">
          {total} {total === 1 ? 'cuenta' : 'cuentas'}
          {filtrada && ' con ese filtro'}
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
                detalle={`${rolDeCuenta(c.rol)} · ${c.tipoDocumento} ${formatearDocumento(c.numeroDocumento)}`}
                nota={`Último ingreso: ${textoUltimoIngreso(c.ultimoIngreso)}`}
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
