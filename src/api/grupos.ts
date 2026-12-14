import { peticion } from './client';
import type { CrearGrupoBody, DiaDeClase, GrupoDetalle, GrupoResumen } from './tipos';

/**
 * Endpoints de back_ins/src/modules/grupos: HU36 (crear), HU37 (consultar),
 * HU38 (editar) y HU32 (docente titular). El listado también alimenta el
 * selector de grupo del registro de estudiantes (HU01).
 */
export const gruposApi = {
  listar: (signal?: AbortSignal) => peticion<GrupoResumen[]>('/grupos', { signal }),

  detalle: (id: string, signal?: AbortSignal) =>
    peticion<GrupoDetalle>(`/grupos/${encodeURIComponent(id)}`, { signal }),

  crear: (body: CrearGrupoBody) => peticion<GrupoDetalle>('/grupos', { method: 'POST', body }),

  renombrar: ({ id, nombre }: { id: string; nombre: string }) =>
    peticion<GrupoDetalle>(`/grupos/${encodeURIComponent(id)}`, { method: 'PATCH', body: { nombre } }),

  cambiarHorario: ({ id, horario }: { id: string; horario: DiaDeClase[] }) =>
    peticion<GrupoDetalle>(`/grupos/${encodeURIComponent(id)}/horario`, {
      method: 'PUT',
      body: { horario },
    }),

  asignarDocente: ({ id, docenteUuid }: { id: string; docenteUuid: string }) =>
    peticion<GrupoDetalle>(`/grupos/${encodeURIComponent(id)}/docente`, {
      method: 'PATCH',
      body: { docenteUuid },
    }),
};
