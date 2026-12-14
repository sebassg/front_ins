import type { DiaDeClase } from '../api/tipos';

/** Los días de clase posibles, lunes a sábado (ISO 8601), como en el diseño (F6). */
export const DIAS = [
  { dia: 1, corto: 'Lun', letra: 'L', nombre: 'lunes' },
  { dia: 2, corto: 'Mar', letra: 'M', nombre: 'martes' },
  { dia: 3, corto: 'Mié', letra: 'M', nombre: 'miércoles' },
  { dia: 4, corto: 'Jue', letra: 'J', nombre: 'jueves' },
  { dia: 5, corto: 'Vie', letra: 'V', nombre: 'viernes' },
  { dia: 6, corto: 'Sáb', letra: 'S', nombre: 'sábado' },
] as const;

const ZONA = 'America/Bogota';

/**
 * HU37-E1: agrupa los días consecutivos con la misma hora, «L–J 12:00 · V 11:00».
 * Es la misma regla de back_ins (`grupos/horario.ts`); aquí sirve para el
 * resumen del formulario antes de guardar.
 */
export function resumirHorario(horario: DiaDeClase[]): string {
  const tramos: { desde: number; hasta: number; hora: string }[] = [];
  for (const { dia, hora } of [...horario].sort((a, b) => a.dia - b.dia)) {
    const ultimo = tramos.at(-1);
    if (ultimo && ultimo.hora === hora && ultimo.hasta === dia - 1) ultimo.hasta = dia;
    else tramos.push({ desde: dia, hasta: dia, hora });
  }
  const letra = (d: number) => DIAS[d - 1].letra;
  return tramos
    .map(({ desde, hasta, hora }) =>
      desde === hasta ? `${letra(desde)} ${hora}` : `${letra(desde)}–${letra(hasta)} ${hora}`,
    )
    .join(' · ');
}

/** La hora de salida de un día del horario, o `null` si ese día no hay clase. */
export function horaDelDia(horario: DiaDeClase[], dia: number): string | null {
  return horario.find((d) => d.dia === dia)?.hora ?? null;
}

/** El día de la semana de hoy en Colombia (1 es lunes, 7 es domingo). */
export function diaDeHoy(ahora = new Date()): number {
  const nombre = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: ZONA }).format(ahora);
  return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(nombre) + 1;
}

/** `YYYY-MM-DD` → «martes 15 dic». */
export function fechaCorta(iso: string): string {
  const [a, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Intl.DateTimeFormat('es-CO', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  })
    .format(new Date(Date.UTC(a, m - 1, d)))
    .replace(',', '')
    .replace(' de ', ' ')
    .replace('.', '');
}
