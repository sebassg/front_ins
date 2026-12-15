import { z } from 'zod';
import type { DiaDeClase } from '../api/tipos';

/** Mismo límite que back_ins/src/modules/grupos/dto/grupo.dto.ts (HU36). */
export const nombreGrupo = z
  .string()
  .transform((n) => n.trim().replace(/\s+/g, ' '))
  .pipe(
    z
      .string()
      .min(1, 'Ingresa el nombre del grupo.')
      .min(3, 'El nombre debe tener entre 3 y 40 caracteres.')
      .max(40, 'El nombre debe tener entre 3 y 40 caracteres.'),
  );

export const MENSAJE_SIN_DIAS = 'Marca al menos un día de clase.';
export const MENSAJE_DIA_SIN_HORA = 'Indica la hora de salida del día.';

/**
 * El horario semanal en el formulario: una fila por día, lunes a sábado, con
 * «hay clase» y su hora. HU36-E3: al menos un día, y cada día marcado con su
 * hora; el error va en la fila del día, no en un aviso general.
 */
export const semana = z
  .array(z.object({ clase: z.boolean(), hora: z.string() }))
  .length(6)
  .superRefine((dias, ctx) => {
    if (!dias.some((d) => d.clase)) {
      ctx.addIssue({ code: 'custom', message: MENSAJE_SIN_DIAS, path: [] });
      return;
    }
    dias.forEach((d, i) => {
      if (d.clase && !/^([01]\d|2[0-3]):[0-5]\d$/.test(d.hora)) {
        ctx.addIssue({ code: 'custom', message: MENSAJE_DIA_SIN_HORA, path: [i, 'hora'] });
      }
    });
  });

export type SemanaForm = z.input<typeof semana>;

export const crearGrupoSchema = z.object({
  nombre: nombreGrupo,
  dias: semana,
  docenteUuid: z.string(),
});
export type CrearGrupoForm = z.input<typeof crearGrupoSchema>;

export const renombrarSchema = z.object({ nombre: nombreGrupo });
export type RenombrarForm = z.input<typeof renombrarSchema>;

export const horarioSchema = z.object({ dias: semana });
export type HorarioForm = z.input<typeof horarioSchema>;

/** La semana del formulario, a partir de un horario (vacía si no hay). */
export function semanaDe(horario: DiaDeClase[] = []): SemanaForm {
  return [1, 2, 3, 4, 5, 6].map((dia) => {
    const hora = horario.find((d) => d.dia === dia)?.hora;
    return { clase: Boolean(hora), hora: hora ?? '' };
  });
}

/** Lo que se envía: solo los días con clase. */
export function horarioDe(dias: SemanaForm): DiaDeClase[] {
  return dias.flatMap((d, i) => (d.clase ? [{ dia: i + 1, hora: d.hora }] : []));
}
