import { peticion } from './client';
import type {
  CrearCuentaBody,
  FichaDeCuenta,
  FiltrosCuentas,
  PaginaCuentas,
  PerfilUsuario,
} from './tipos';

/** Endpoints de back_ins/src/modules/usuarios para el personal administrativo (HU28, HU29). */

export const POR_PAGINA_CUENTAS = 20;

export const usuariosApi = {
  crear: (body: CrearCuentaBody) =>
    peticion<PerfilUsuario>('/usuarios', { method: 'POST', body }),

  buscar: (
    { buscar, rol, estado, pagina }: FiltrosCuentas & { buscar: string; pagina: number },
    signal?: AbortSignal,
  ) => {
    const query = new URLSearchParams({
      pagina: String(pagina),
      porPagina: String(POR_PAGINA_CUENTAS),
    });
    if (buscar) query.set('buscar', buscar);
    if (rol) query.set('rol', rol);
    if (estado) query.set('estado', estado);
    return peticion<PaginaCuentas>(`/usuarios?${query}`, { signal });
  },

  /** HU32: las cuentas docentes, para elegir la titular de un grupo. */
  docentes: async (signal?: AbortSignal) => {
    const query = new URLSearchParams({ rol: 'DOCENTE', pagina: '1', porPagina: '100' });
    const { usuarios } = await peticion<PaginaCuentas>(`/usuarios?${query}`, { signal });
    return usuarios;
  },

  /** HU27-E3: impide nuevos ingresos y cierra las sesiones abiertas. */
  desactivar: (uuid: string) =>
    peticion<void>(`/usuarios/${encodeURIComponent(uuid)}/desactivar`, { method: 'PATCH' }),

  ficha: (uuid: string, signal?: AbortSignal) =>
    peticion<FichaDeCuenta>(`/usuarios/${encodeURIComponent(uuid)}`, { signal }),
};
