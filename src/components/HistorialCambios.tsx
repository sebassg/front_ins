import { fechaAsiento } from '../estudiantes/formato';

export interface Asiento {
  fecha: string;
  titulo: string;
  detalle: string;
}

/**
 * «Historial de auditoría» (Figma 49:245): una línea de tiempo de lo que
 * cambió, cuándo y quién. Lo usan la ficha del estudiante (HU03) y el grupo
 * (HU38-E3).
 */
export function HistorialCambios({
  asientos,
  titulo = 'HISTORIAL DE AUDITORÍA',
}: {
  asientos: Asiento[];
  titulo?: string;
}) {
  return (
    <section className="tarjeta historial" aria-labelledby="historial-titulo">
      <h2 id="historial-titulo" className="t-etiqueta t-sutil">
        {titulo}
      </h2>
      {asientos.length === 0 ? (
        <p className="t-pequeno t-suave">Aún no hay cambios registrados.</p>
      ) : (
        <ol className="historial__lista">
          {asientos.map((a, i) => (
            <li key={`${a.fecha}-${i}`} className="asiento">
              <span className="asiento__punto" aria-hidden="true" />
              <div className="asiento__texto">
                <p className="t-etiqueta t-sutil">{fechaAsiento(a.fecha)}</p>
                <p className="t-pequeno asiento__titulo">{a.titulo}</p>
                <p className="t-pequeno t-suave">{a.detalle}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
