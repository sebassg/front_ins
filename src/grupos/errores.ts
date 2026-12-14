import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { ApiError } from '../api/client';
import { aplicarErroresDelServidor } from '../formularios/errores';

/**
 * Los errores de back_ins/src/modules/grupos llevan `campo`: `nombre`
 * (HU36-E2), `horario` (HU36-E3, HU38-E2) o `docenteUuid` (HU32-E2). En el
 * formulario el horario se llama `dias`.
 */
export function aplicarErroresDeGrupo<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
): string | null {
  if (error instanceof ApiError && error.campo === 'horario') {
    setError('dias' as Path<T>, { type: 'server', message: error.message }, { shouldFocus: true });
    return null;
  }
  return aplicarErroresDelServidor(error, setError, ['nombre', 'docenteUuid'] as Path<T>[]);
}
