import { MOTIVOS_CAMBIO, type CambioPuntual } from '../api/tipos';
import { listaDeFechas } from '../grupos/horario';

/**
 * «Próximos cambios» (F7 pasos 1 y 7; HU37-E2): los cambios puntuales de hoy
 * en adelante, uno por aviso —«jue 10 y vie 11 dic · 10:30»—, con su motivo.
 */
export function ProximosCambios({ cambios }: { cambios: CambioPuntual[] }) {
  const porCambio = new Map<string, CambioPuntual[]>();
  for (const c of cambios) porCambio.set(c.cambio, [...(porCambio.get(c.cambio) ?? []), c]);

  return (
    <section className="tarjeta" aria-label="Próximos cambios">
      <h2 className="t-etiqueta t-sutil">PRÓXIMOS CAMBIOS</h2>
      {porCambio.size === 0 ? (
        <p className="t-pequeno t-suave">No hay cambios registrados.</p>
      ) : (
        <ul className="historial__lista">
          {[...porCambio.values()].map((dias) => {
            const c = dias[0];
            const motivo = c.motivo === 'OTRO' && c.detalle ? c.detalle : MOTIVOS_CAMBIO[c.motivo];
            return (
              <li key={c.cambio} className="asiento">
                <span className="asiento__punto" aria-hidden="true" />
                <div className="asiento__texto">
                  <p className="t-pequeno asiento__titulo">
                    {listaDeFechas(dias.map((d) => d.fecha))} · {c.hora}
                  </p>
                  <p className="t-pequeno t-suave">
                    {motivo}
                    {c.autor ? ` · ${c.autor}` : ''}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
