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

/** La fecha de hoy en Colombia, `YYYY-MM-DD`. */
export function hoyISO(ahora = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(ahora);
}

/** El día de la semana ISO (1 es lunes, 7 es domingo) de una fecha `YYYY-MM-DD`. */
export function diaDeSemana(fecha: string): number {
  const [a, m, d] = fecha.split('-').map(Number);
  const dia = new Date(Date.UTC(a, m - 1, d)).getUTCDay();
  return dia === 0 ? 7 : dia;
}

/** `YYYY-MM-DD` → «jue 10 dic». */
export function fechaDia(iso: string): string {
  const [a, m, d] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat('es-CO', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
    .format(new Date(Date.UTC(a, m - 1, d)))
    .replace(/[,.]/g, '')
    .replace(' de ', ' ');
}

/** «jue 10 dic», «jue 10 dic y vie 11 dic», «lun 14 dic, mar 15 dic y mié 16 dic». */
export function listaDeFechas(fechas: string[]): string {
  const textos = [...fechas].sort().map(fechaDia);
  return textos.length <= 1 ? (textos[0] ?? '') : `${textos.slice(0, -1).join(', ')} y ${textos.at(-1)}`;
}

/** Lo que el front sabe de un grupo para saber su hora de salida en una fecha. */
interface ConHorario {
  horario: DiaDeClase[];
  horarioProgramado: { vigenteDesde: string; horario: DiaDeClase[] } | null;
  proximosCambios: { fecha: string; hora: string }[];
}

/** La hora del horario semanal que rige esa fecha, sin cambios puntuales. */
export function horaHabitual(grupo: ConHorario, fecha: string): string | null {
  const programado = grupo.horarioProgramado;
  const horario = programado && fecha >= programado.vigenteDesde ? programado.horario : grupo.horario;
  return horaDelDia(horario, diaDeSemana(fecha));
}

/**
 * La hora de salida efectiva de una fecha (RN-S54): el cambio puntual de ese
 * día si lo hay (HU23); si no, la del horario semanal. Es la misma regla de
 * `HoraSalidaService` en back_ins, con lo que trae el detalle del grupo.
 */
export function horaEfectiva(grupo: ConHorario, fecha: string): string | null {
  return grupo.proximosCambios.find((c) => c.fecha === fecha)?.hora ?? horaHabitual(grupo, fecha);
}
