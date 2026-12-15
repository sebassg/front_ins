import { PARENTESCOS, type Adulto } from '../api/tipos';
import { formatearDocumento } from '../estudiantes/formato';

const ZONA = 'America/Bogota';

/** `2026-12-15T17:04:00Z` → «12:04», en la hora de la institución. */
export function horaDe(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: ZONA,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(iso));
}

const deISO = (iso: string) => {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d));
};

/** `2026-11-24` → «martes 24 de noviembre». */
export function fechaLarga(iso: string): string {
  return new Intl.DateTimeFormat('es-CO', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
    .format(deISO(iso))
    .replace(',', '');
}

/** Días de calendario entre dos fechas `YYYY-MM-DD`. */
export const diasEntre = (desde: string, hasta: string) =>
  Math.round((deISO(hasta).getTime() - deISO(desde).getTime()) / 86_400_000);

/** «CC 1.094.887.213». */
export const documentoDe = (a: Pick<Adulto, 'tipoDocumento' | 'numeroDocumento'>) =>
  `${a.tipoDocumento} ${formatearDocumento(a.numeroDocumento)}`;

export const parentescoDe = (a: Pick<Adulto, 'parentesco'>) => PARENTESCOS[a.parentesco];

/** Los documentos se copian a menudo con puntos o espacios; el servidor los espera sin ellos. */
export const limpiarDocumento = (valor: string) => valor.replace(/[.\s]/g, '');
