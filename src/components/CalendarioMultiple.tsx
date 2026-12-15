import { useState } from 'react';

const MES = new Intl.DateTimeFormat('es-CO', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const DIA_LARGO = new Intl.DateTimeFormat('es-CO', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});
const CABECERA = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

const iso = (f: Date) => f.toISOString().slice(0, 10);
const desdeISO = (v: string) => {
  const [a, m, d] = v.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d));
};

/** Las semanas del mes (lunes primero), con `null` en los huecos. */
function semanas(anio: number, mes: number): (string | null)[][] {
  const primero = new Date(Date.UTC(anio, mes, 1));
  const hueco = (primero.getUTCDay() + 6) % 7;
  const dias = new Date(Date.UTC(anio, mes + 1, 0)).getUTCDate();
  const celdas: (string | null)[] = [
    ...Array.from({ length: hueco }, () => null),
    ...Array.from({ length: dias }, (_, i) => iso(new Date(Date.UTC(anio, mes, i + 1)))),
  ];
  while (celdas.length % 7) celdas.push(null);
  return Array.from({ length: celdas.length / 7 }, (_, i) => celdas.slice(i * 7, i * 7 + 7));
}

/**
 * «Calendario de selección múltiple» (F7 paso 2; HU23-E1): fechas sueltas
 * desde `desde`, una pulsación por día. `habilitado` deja fuera los días sin
 * clase. Cada día es un botón con su fecha completa como nombre accesible.
 */
export function CalendarioMultiple({
  seleccion,
  onCambiar,
  desde,
  habilitado = () => true,
  etiqueta,
}: {
  seleccion: string[];
  onCambiar: (fechas: string[]) => void;
  /** Primer día elegible, `YYYY-MM-DD`. */
  desde: string;
  habilitado?: (fecha: string) => boolean;
  etiqueta: string;
}) {
  const inicio = desdeISO(desde);
  const [vista, setVista] = useState({ anio: inicio.getUTCFullYear(), mes: inicio.getUTCMonth() });
  const elegidas = new Set(seleccion);
  const enPrimerMes = vista.anio === inicio.getUTCFullYear() && vista.mes === inicio.getUTCMonth();

  const mover = (delta: number) =>
    setVista(({ anio, mes }) => {
      const f = new Date(Date.UTC(anio, mes + delta, 1));
      return { anio: f.getUTCFullYear(), mes: f.getUTCMonth() };
    });

  const alternar = (fecha: string) =>
    onCambiar(elegidas.has(fecha) ? seleccion.filter((f) => f !== fecha) : [...seleccion, fecha].sort());

  const titulo = MES.format(new Date(Date.UTC(vista.anio, vista.mes, 1)));

  return (
    <section className="calendario" aria-label={etiqueta}>
      <div className="calendario__cabecera">
        <button
          type="button"
          className="calendario__mover"
          onClick={() => mover(-1)}
          disabled={enPrimerMes}
          aria-label="Mes anterior"
        >
          ‹
        </button>
        <p className="calendario__mes" aria-live="polite">
          {titulo.charAt(0).toUpperCase() + titulo.slice(1)}
        </p>
        <button type="button" className="calendario__mover" onClick={() => mover(1)} aria-label="Mes siguiente">
          ›
        </button>
      </div>
      <div className="calendario__rejilla" role="group" aria-label={titulo}>
        {CABECERA.map((d, i) => (
          <span key={i} className="calendario__dia-semana" aria-hidden="true">
            {d}
          </span>
        ))}
        {semanas(vista.anio, vista.mes)
          .flat()
          .map((fecha, i) => {
            if (!fecha) return <span key={`h${i}`} />;
            const activo = fecha >= desde && habilitado(fecha);
            const elegido = elegidas.has(fecha);
            return (
              <button
                key={fecha}
                type="button"
                className={`calendario__fecha${elegido ? ' calendario__fecha--elegida' : ''}${fecha === desde ? ' calendario__fecha--hoy' : ''}`}
                aria-pressed={elegido}
                aria-label={DIA_LARGO.format(desdeISO(fecha))}
                disabled={!activo}
                onClick={() => alternar(fecha)}
              >
                {Number(fecha.slice(8))}
              </button>
            );
          })}
      </div>
    </section>
  );
}
