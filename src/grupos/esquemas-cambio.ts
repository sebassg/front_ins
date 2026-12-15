import { z } from 'zod';
import { MOTIVOS_CAMBIO } from '../api/tipos';

/**
 * HU23-E2 en el formulario: hora, motivo y, si es «otro», su detalle. Los
 * mensajes son los del catálogo de EP05. Que la hora no sea la misma de un día
 * elegido lo comprueba la página, que conoce el horario del grupo.
 */
export const cambioHoraSchema = z
  .object({
    hora: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Indica la nueva hora de salida.'),
    motivo: z.union([z.enum(Object.keys(MOTIVOS_CAMBIO) as [keyof typeof MOTIVOS_CAMBIO]), z.literal('')]).refine(
      (m) => m !== '',
      'Indica el motivo del cambio.',
    ),
    detalle: z.string().trim().max(200, 'Usa máximo 200 caracteres.'),
  })
  .superRefine((f, ctx) => {
    if (f.motivo === 'OTRO' && f.detalle.length < 10) {
      ctx.addIssue({ code: 'custom', path: ['detalle'], message: 'Describe el motivo (mínimo 10 caracteres).' });
    }
  });

export type CambioHoraForm = z.input<typeof cambioHoraSchema>;
