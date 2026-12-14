import { useQuery } from '@tanstack/react-query';
import { usuariosApi } from '../api/usuarios';

/** Las cuentas docentes, con la clave que comparten el selector y el historial. */
export function useDocentes() {
  return useQuery({
    queryKey: ['cuentas', 'docentes'],
    queryFn: ({ signal }) => usuariosApi.docentes(signal),
  });
}
