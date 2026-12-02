import { peticion } from './client';
import type { CrearCuentaBody, FichaDeCuenta, PaginaCuentas, PerfilUsuario } from './tipos';

/** Endpoints de back_ins/src/modules/usuarios para el personal administrativo (HU28, HU29). */

export const POR_PAGINA_CUENTAS = 20;

export const usuariosApi = {
  crear: (body: CrearCuentaBody) =>
    peticion<PerfilUsuario>('/usuarios', { method: 'POST', body }),

  buscar: ({ buscar, pagina }: { buscar: string; pagina: number }, signal?: AbortSignal) => {
    const query = new URLSearchParams({
      pagina: String(pagina),
      porPagina: String(POR_PAGINA_CUENTAS),
    });
    if (buscar) query.set('buscar', buscar);
    return peticion<PaginaCuentas>(`/usuarios?${query}`, { signal });
  },

  ficha: (uuid: string, signal?: AbortSignal) =>
    peticion<FichaDeCuenta>(`/usuarios/${encodeURIComponent(uuid)}`, { signal }),
};
