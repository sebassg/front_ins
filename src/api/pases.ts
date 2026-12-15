import { peticion } from './client';
import type {
  Autorizacion,
  AutorizacionConAviso,
  EntregaRegistrada,
  EntregarBody,
  PaseDeHoy,
  PaseDeTercero,
  Presentado,
  RegistrarAutorizacionBody,
  SalidaDelGrupo,
  VentanaAutorizacion,
  Veredicto,
} from './tipos';

/** Endpoints de back_ins/src/modules/pases: el acudiente titular (HU04, HU05). */
export const pasesApi = {
  mios: (signal?: AbortSignal) => peticion<PaseDeHoy[]>('/pases/mios', { signal }),

  ventana: (estudianteUuid: string, signal?: AbortSignal) =>
    peticion<VentanaAutorizacion>(
      `/autorizaciones/ventana?estudianteUuid=${encodeURIComponent(estudianteUuid)}`,
      { signal },
    ),

  autorizar: (body: RegistrarAutorizacionBody) =>
    peticion<AutorizacionConAviso>('/autorizaciones', { method: 'POST', body }),

  autorizaciones: (signal?: AbortSignal) => peticion<Autorizacion[]>('/autorizaciones/mias', { signal }),

  paseDeTercero: (uuid: string, signal?: AbortSignal) =>
    peticion<PaseDeTercero>(`/autorizaciones/${encodeURIComponent(uuid)}/pase`, { signal }),

  cancelar: (uuid: string) =>
    peticion<AutorizacionConAviso>(`/autorizaciones/${encodeURIComponent(uuid)}`, { method: 'DELETE' }),
};

/** Endpoints de back_ins/src/modules/entregas: la docente en la portería (HU06). */
export const entregasApi = {
  grupo: (id: string, signal?: AbortSignal) =>
    peticion<SalidaDelGrupo>(`/entregas/grupo/${encodeURIComponent(id)}`, { signal }),

  validar: (body: Presentado) => peticion<Veredicto[]>('/entregas/validar', { method: 'POST', body }),

  entregar: (body: EntregarBody) => peticion<EntregaRegistrada>('/entregas', { method: 'POST', body }),
};
