import type { DiaDeClase } from '../api/tipos';
import { DIAS, horaDelDia } from '../grupos/horario';

/**
 * El horario semanal en lectura (plantilla de grupos, HU37-E2): los seis días
 * con su hora de salida, y «—» los días sin clase. `resaltar` marca hoy.
 */
export function ResumenHorario({
  horario,
  titulo,
  resaltar,
}: {
  horario: DiaDeClase[];
  titulo: string;
  resaltar?: number;
}) {
  return (
    <section className="tarjeta" aria-label={titulo}>
      <h2 className="t-etiqueta t-sutil">{titulo.toUpperCase()}</h2>
      <dl className="semana-lectura">
        {DIAS.map(({ dia, letra, nombre }) => {
          const hora = horaDelDia(horario, dia);
          return (
            <div
              key={dia}
              className={`semana-lectura__dia${hora ? '' : ' semana-lectura__dia--sin-clase'}${resaltar === dia ? ' semana-lectura__dia--hoy' : ''}`}
            >
              <dt>
                <abbr title={nombre}>{letra}</abbr>
              </dt>
              <dd>{hora ?? '—'}</dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
