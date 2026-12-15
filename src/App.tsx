import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { ApiError } from './api/client';
import { AuthProvider } from './auth/AuthProvider';
import { RutaPorRol } from './auth/RutaPorRol';
import { RutaProtegida, RutaSoloAnonimo } from './auth/RutaProtegida';
import { FijarContrasenaPage } from './pages/FijarContrasenaPage';
import { IniciarSesionPage } from './pages/IniciarSesionPage';
import { AppLayout } from './components/AppLayout';
import { InicioPage } from './pages/InicioPage';
import { MasPage } from './pages/MasPage';
import { SeccionPendientePage } from './pages/SeccionPendientePage';
import { SolicitarEnlacePage } from './pages/SolicitarEnlacePage';
import { AutorizacionesPage } from './pages/acudiente/AutorizacionesPage';
import { MiPasePage } from './pages/acudiente/MiPasePage';
import { NuevaAutorizacionPage } from './pages/acudiente/NuevaAutorizacionPage';
import { PaseTerceroPage } from './pages/acudiente/PaseTerceroPage';
import { CuentasPage } from './pages/cuentas/CuentasPage';
import { FichaCuentaPage } from './pages/cuentas/FichaCuentaPage';
import { NuevaCuentaPage } from './pages/cuentas/NuevaCuentaPage';
import { EditarFichaPage } from './pages/estudiantes/EditarFichaPage';
import { EstudiantesPage } from './pages/estudiantes/EstudiantesPage';
import { FichaEstudiantePage } from './pages/estudiantes/FichaEstudiantePage';
import { RegistrarEstudiantePage } from './pages/estudiantes/RegistrarEstudiantePage';
import { CambiarHoraPage } from './pages/grupos/CambiarHoraPage';
import { EditarGrupoPage } from './pages/grupos/EditarGrupoPage';
import { GrupoPage } from './pages/grupos/GrupoPage';
import { GruposPage } from './pages/grupos/GruposPage';
import { HoraSalidaPage } from './pages/grupos/HoraSalidaPage';
import { HorarioGrupoPage } from './pages/grupos/HorarioGrupoPage';
import { MiGrupoPage } from './pages/grupos/MiGrupoPage';
import { NuevoGrupoPage } from './pages/grupos/NuevoGrupoPage';
import { TitularGrupoPage } from './pages/grupos/TitularGrupoPage';

function crearQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Un 4xx no mejora reintentando; un fallo de red, sí.
        retry: (intentos, error) =>
          intentos < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
        refetchOnWindowFocus: false,
      },
    },
  });
}

export function App() {
  const [queryClient] = useState(crearQueryClient);
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <Rutas />
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export function Rutas() {
  return (
    <Routes>
      <Route element={<RutaSoloAnonimo />}>
        <Route path="/iniciar-sesion" element={<IniciarSesionPage />} />
        <Route
          path="/recuperar-contrasena"
          element={<SolicitarEnlacePage variante="recuperar" />}
        />
        <Route
          path="/reenviar-activacion"
          element={<SolicitarEnlacePage variante="activar" />}
        />
      </Route>
      {/* Los enlaces del correo abren aunque haya otra sesión en el equipo. */}
      <Route
        path="/restablecer-contrasena"
        element={<FijarContrasenaPage variante="restablecer" />}
      />
      <Route path="/activar-cuenta" element={<FijarContrasenaPage variante="activar" />} />
      <Route element={<RutaProtegida />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<InicioPage />} />
          <Route path="/mas" element={<MasPage />} />
          {/* EP01 (HU01 a HU03): estudiantes y acudientes titulares, solo personal administrativo. */}
          <Route element={<RutaPorRol roles={['ADMINISTRATIVO']} />}>
            <Route path="/estudiantes" element={<EstudiantesPage />} />
            {/* HU28 y HU29 (flujo F8): cuentas del personal. */}
            <Route path="/cuentas" element={<CuentasPage />} />
            <Route path="/cuentas/nueva" element={<NuevaCuentaPage />} />
            <Route path="/cuentas/:uuid" element={<FichaCuentaPage />} />
            <Route path="/estudiantes/nuevo" element={<RegistrarEstudiantePage />} />
            <Route path="/estudiantes/:uuid" element={<FichaEstudiantePage />} />
            <Route path="/estudiantes/:uuid/editar" element={<EditarFichaPage />} />
            {/* HU36 a HU38 y HU32 (flujo F6): grupos, horario semanal y docente titular. */}
            <Route path="/grupos" element={<GruposPage />} />
            <Route path="/grupos/nuevo" element={<NuevoGrupoPage />} />
            <Route path="/grupos/:id" element={<GrupoPage />} />
            <Route path="/grupos/:id/editar" element={<EditarGrupoPage />} />
            <Route path="/grupos/:id/horario" element={<HorarioGrupoPage />} />
            <Route path="/grupos/:id/titular" element={<TitularGrupoPage />} />
            {/* HU23-E4: el personal administrativo cambia la hora de cualquier grupo. */}
            <Route path="/grupos/:id/cambiar-hora" element={<CambiarHoraPage />} />
          </Route>
          {/* HU37-E3: la docente ve su grupo en modo lectura. */}
          <Route element={<RutaPorRol roles={['DOCENTE']} />}>
            <Route path="/grupo" element={<MiGrupoPage />} />
            {/* HU23: la titular cambia la hora de salida de unos días de su grupo. */}
            <Route path="/hora-salida" element={<HoraSalidaPage />} />
            <Route path="/hora-salida/:id/cambiar" element={<CambiarHoraPage />} />
          </Route>
          {/* HU04 y HU05 (flujos F2 y F3): el pase y las autorizaciones del acudiente titular. */}
          <Route element={<RutaPorRol roles={['ACUDIENTE']} />}>
            <Route path="/pase" element={<MiPasePage />} />
            <Route path="/autorizar" element={<AutorizacionesPage />} />
            <Route path="/autorizar/nueva" element={<NuevaAutorizacionPage />} />
            <Route path="/autorizar/:uuid" element={<PaseTerceroPage />} />
          </Route>
          <Route path="/:seccion" element={<SeccionPendientePage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
