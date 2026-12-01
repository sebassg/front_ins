import { createContext, useContext } from 'react';
import type { UsuarioSesion } from '../api/sesion-storage';

export type EstadoSesion = 'cargando' | 'anonimo' | 'autenticado';

export interface AuthContexto {
  estado: EstadoSesion;
  usuario: UsuarioSesion | null;
  iniciarSesion: (numeroDocumento: string, contrasena: string) => Promise<void>;
  cerrarSesion: () => Promise<void>;
  /**
   * Olvida la sesión de este equipo sin avisar al servidor: para cuando el
   * servidor ya la cerró, como al restablecer la contraseña (HU12-E7).
   */
  descartarSesionLocal: () => void;
}

export const AuthContext = createContext<AuthContexto | null>(null);

export function useAuth(): AuthContexto {
  const contexto = useContext(AuthContext);
  if (!contexto) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return contexto;
}
