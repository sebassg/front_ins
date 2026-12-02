import { z } from 'zod';
import { ROLES_DE_PERSONAL, TIPOS_DOCUMENTO } from '../api/tipos';

/**
 * Mismas reglas que back_ins/src/modules/usuarios/dto/usuario.dto.ts (HU28).
 * Cada mensaje dice qué hacer, no qué falló (componente «Campo», 8:90).
 */
export const crearCuentaSchema = z.object({
  tipoDocumento: z.enum(Object.keys(TIPOS_DOCUMENTO) as [keyof typeof TIPOS_DOCUMENTO]),
  numeroDocumento: z
    .string()
    .trim()
    .min(1, 'Ingresa el número de documento.')
    .min(3, 'Revisa el documento: debe tener entre 3 y 20 caracteres.')
    .max(20, 'Revisa el documento: debe tener entre 3 y 20 caracteres.'),
  nombres: z
    .string()
    .trim()
    .min(1, 'Ingresa los nombres.')
    .min(2, 'Escribe los nombres completos.')
    .max(100, 'Usa máximo 100 caracteres.'),
  apellidos: z
    .string()
    .trim()
    .min(1, 'Ingresa los apellidos.')
    .min(2, 'Escribe los apellidos completos.')
    .max(100, 'Usa máximo 100 caracteres.'),
  correo: z
    .string()
    .trim()
    .min(1, 'Ingresa el correo institucional: allí llega el enlace de activación.')
    .max(150, 'Usa máximo 150 caracteres.')
    .pipe(z.email('Revisa el correo: debe verse como nombre@dominio.com.')),
  // HU28-E2: hay una sola puerta de acceso y el acudiente entra con su
  // documento; un usuario de solo dígitos podría coincidir con uno.
  usuarioInstitucional: z
    .string()
    .trim()
    .min(1, 'Ingresa el usuario institucional.')
    .min(3, 'El usuario institucional debe tener entre 3 y 20 caracteres.')
    .max(20, 'El usuario institucional debe tener entre 3 y 20 caracteres.')
    .regex(
      /^[A-Za-z0-9._-]+$/,
      'Usa solo letras sin tilde, números, punto, guion o guion bajo.',
    )
    .regex(/[A-Za-z]/, 'El usuario institucional debe contener al menos una letra.'),
  telefono: z.string().trim().max(20, 'Usa máximo 20 caracteres.'),
  rol: z.enum(Object.keys(ROLES_DE_PERSONAL) as [keyof typeof ROLES_DE_PERSONAL], {
    error: 'Elige el rol: docente o administrativo.',
  }),
});
export type CrearCuentaForm = z.input<typeof crearCuentaSchema>;
