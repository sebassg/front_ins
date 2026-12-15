import { useQuery } from '@tanstack/react-query';
import { pasesApi } from '../api/pases';

/**
 * Los pases de hoy (HU04). Se vuelven a pedir cada 20 segundos y al regresar
 * a la aplicación: así el pase cambia a «Usado» poco después de la entrega y
 * ajusta su hora si la docente la cambia (HU23-E3).
 */
export function usePasesDeHoy() {
  return useQuery({
    queryKey: ['pases'],
    queryFn: ({ signal }) => pasesApi.mios(signal),
    refetchInterval: 20_000,
    refetchOnWindowFocus: 'always',
  });
}
