import { useQuery } from '@tanstack/react-query';
import { entregasApi } from '../../api/pases';

/** La salida de un grupo hoy; se refresca sola mientras la pantalla está abierta. */
export function useSalida(grupoId: string) {
  return useQuery({
    queryKey: ['salida', grupoId],
    queryFn: ({ signal }) => entregasApi.grupo(grupoId, signal),
    refetchInterval: 20_000,
  });
}
