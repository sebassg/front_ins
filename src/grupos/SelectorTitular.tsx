import { useQuery } from '@tanstack/react-query';
import type { UseFormRegisterReturn } from 'react-hook-form';
import { gruposApi } from '../api/grupos';
import type { CuentaDePersonal } from '../api/tipos';
import { Alerta } from '../components/Alerta';
import { Cargando } from '../components/Cargando';
import { nombreDe } from './etiquetas';
import { useDocentes } from './useDocentes';

function motivo(c: CuentaDePersonal): string | null {
  if (c.estado === 'PENDIENTE_ACTIVACION') return 'Cuenta pendiente de activación';
  if (c.estado !== 'ACTIVO') return 'Cuenta desactivada';
  return null;
}

/**
 * «Elegir la docente titular» (F6 paso 5; HU32-E1, E2): solo una cuenta
 * docente activa se puede elegir. Las demás se ven, deshabilitadas y con el
 * porqué, para que nadie la busque sin saber que existe.
 */
export function SelectorTitular({
  registro,
  error,
  opcional = false,
  grupoActual,
}: {
  registro: UseFormRegisterReturn;
  error?: string;
  /** Al crear el grupo la titular es opcional (HU36-E1). */
  opcional?: boolean;
  /** El grupo que se edita, para no decir «Titular de» su propio nombre. */
  grupoActual?: string;
}) {
  const docentes = useDocentes();
  const grupos = useQuery({ queryKey: ['grupos'], queryFn: ({ signal }) => gruposApi.listar(signal) });

  if (docentes.isPending) return <Cargando />;
  if (docentes.isError) return <Alerta nivel="advertencia" titulo={docentes.error.message} />;

  const titularDe = new Map<string, string[]>();
  for (const g of grupos.data ?? []) {
    if (g.docente && g.id !== grupoActual) {
      titularDe.set(g.docente.uuid, [...(titularDe.get(g.docente.uuid) ?? []), g.nombre]);
    }
  }
  const lista = [...docentes.data].sort((a, b) => Number(Boolean(motivo(a))) - Number(Boolean(motivo(b))));
  const hayPendientes = lista.some((c) => motivo(c));

  return (
    <fieldset className="seccion-formulario">
      <legend className="eyebrow">Docente titular{opcional ? ' (opcional)' : ' *'}</legend>
      <p className="t-pequeno t-suave">Solo se pueden elegir cuentas docentes activas.</p>
      {error && <p className="campo__error">{error}</p>}
      {lista.length === 0 && (
        <p className="t-pequeno t-suave">Aún no hay cuentas docentes. Créalas en Cuentas.</p>
      )}
      <div className="opciones-tarjeta">
        {opcional && (
          <label className="opcion-tarjeta">
            <input type="radio" value="" {...registro} />
            <span className="opcion-tarjeta__texto">
              <span>Sin titular por ahora</span>
              <span className="opcion-tarjeta__detalle">Se puede asignar después.</span>
            </span>
          </label>
        )}
        {lista.map((c) => {
          const noElegible = motivo(c);
          const grupos = titularDe.get(c.uuid);
          return (
            <label key={c.uuid} className="opcion-tarjeta">
              <input type="radio" value={c.uuid} disabled={Boolean(noElegible)} {...registro} />
              <span className="opcion-tarjeta__texto">
                <span>{nombreDe(c)}</span>
                <span className="opcion-tarjeta__detalle">
                  {noElegible ?? (grupos ? `Titular de ${grupos.join(', ')}` : 'Sin grupo asignado')}
                </span>
              </span>
            </label>
          );
        })}
      </div>
      {hayPendientes && (
        <p className="t-pequeno t-suave">
          La titular de un grupo debe ser una cuenta docente activa. Si aún no activa su cuenta, se le
          asigna cuando lo haga.
        </p>
      )}
    </fieldset>
  );
}
