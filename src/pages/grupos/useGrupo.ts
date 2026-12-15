import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'react-router';
import { gruposApi } from '../../api/grupos';
import type { GrupoDetalle } from '../../api/tipos';

/** El grupo de la ruta `/grupos/:id`, con la clave que invalidan las ediciones. */
export function useGrupo() {
  const { id = '' } = useParams();
  const grupo = useQuery({
    queryKey: ['grupo', id],
    queryFn: ({ signal }) => gruposApi.detalle(id, signal),
  });
  return { id, grupo };
}

/** Guardar el grupo devuelto en la caché del detalle y refrescar el listado. */
export function useGuardarGrupo(id: string) {
  const queryClient = useQueryClient();
  return async (grupo: GrupoDetalle) => {
    queryClient.setQueryData(['grupo', id], grupo);
    await queryClient.invalidateQueries({ queryKey: ['grupos'] });
  };
}
