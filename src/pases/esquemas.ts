import { z } from 'zod';
import { PARENTESCOS } from '../api/tipos';
import { limpiarDocumento } from './formato';

/** Un tercero es un adulto: sin tarjeta de identidad ni registro civil (HU05). */
export const DOCUMENTOS_DE_ADULTO = ['CC', 'CE', 'PA', 'PEP'] as const;

const documento = (vacio: string) =>
  z
    .string()
    .transform(limpiarDocumento)
    .pipe(
      z
        .string()
        .min(1, vacio)
        .regex(/^[A-Za-z0-9-]{3,20}$/, 'Revisa el documento: debe tener entre 3 y 20 letras o números.'),
    );

const nombre = (que: string) =>
  z.string().trim().min(1, `Ingresa ${que}.`).min(2, `Escribe ${que} completos.`).max(100, 'Usa máximo 100 caracteres.');

/** Mismas reglas que back_ins/src/modules/pases/dto/autorizacion.dto.ts. */
export const terceroSchema = z.object({
  nombres: nombre('los nombres del tercero'),
  apellidos: nombre('los apellidos del tercero'),
  tipoDocumento: z.enum(DOCUMENTOS_DE_ADULTO),
  numeroDocumento: documento('Ingresa el documento del tercero.'),
  parentesco: z.enum(Object.keys(PARENTESCOS) as [keyof typeof PARENTESCOS], {
    error: 'Selecciona el parentesco con el estudiante.',
  }),
  /** Opcional: vacío no se envía. */
  correo: z
    .string()
    .trim()
    .transform((v) => v || undefined)
    .pipe(
      z
        .email('Revisa el correo: debe verse como nombre@correo.com.')
        .max(150, 'Usa máximo 150 caracteres.')
        .optional(),
    ),
});
export type TerceroForm = z.input<typeof terceroSchema>;
export type Tercero = z.output<typeof terceroSchema>;

/** HU06-E8: el documento que digita la docente. */
export const documentoSchema = z.object({ documento: documento('Ingresa el documento del adulto.') });
export type DocumentoForm = z.input<typeof documentoSchema>;
