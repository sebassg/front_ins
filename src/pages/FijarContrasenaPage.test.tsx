import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { guardarSesion, leerSesion } from '../api/sesion-storage';
import { AuthProvider } from '../auth/AuthProvider';
import { cuerpo, fetchFalso, tokenFalso } from '../test/fetch-falso';
import { FijarContrasenaPage } from './FijarContrasenaPage';

function renderizar(url: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[url]}>
        <AuthProvider>
          <Routes>
            <Route path="/restablecer-contrasena" element={<FijarContrasenaPage variante="restablecer" />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('restablecer contraseña (HU12-E7)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('envía el token del enlace con la contraseña nueva', async () => {
    const { llamadas } = fetchFalso({
      'POST /auth/restablecer-contrasena': () => ({ status: 204 }),
    });
    renderizar('/restablecer-contrasena?token=abc123');

    await userEvent.type(screen.getByLabelText('Contraseña nueva'), 'nueva-clave-1');
    await userEvent.type(screen.getByLabelText('Confirma la contraseña'), 'nueva-clave-1');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar contraseña' }));

    expect(await screen.findByText('Contraseña actualizada')).toBeInTheDocument();
    expect(cuerpo(llamadas[0].init)).toEqual({ token: 'abc123', contrasena: 'nueva-clave-1' });
  });

  it('olvida la sesión de este equipo, que el servidor ya cerró', async () => {
    guardarSesion({
      refreshToken: 'r-1',
      usuario: { uuid: 'u-1', nombres: 'Ana', apellidos: 'Gómez', rol: 'ACUDIENTE' },
    });
    fetchFalso({
      'POST /auth/renovar': () => ({
        status: 200,
        body: { accessToken: tokenFalso({ rol: 'ACUDIENTE' }), refreshToken: 'r-2' },
      }),
      'POST /auth/restablecer-contrasena': () => ({ status: 204 }),
    });
    renderizar('/restablecer-contrasena?token=abc123');

    await userEvent.type(screen.getByLabelText('Contraseña nueva'), 'nueva-clave-1');
    await userEvent.type(screen.getByLabelText('Confirma la contraseña'), 'nueva-clave-1');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar contraseña' }));

    expect(await screen.findByText('Contraseña actualizada')).toBeInTheDocument();
    expect(leerSesion()).toBeNull();
  });

  it('exige que las contraseñas coincidan y tengan 8 caracteres', async () => {
    const { mock } = fetchFalso({});
    renderizar('/restablecer-contrasena?token=abc123');

    await userEvent.type(screen.getByLabelText('Contraseña nueva'), 'corta');
    await userEvent.type(screen.getByLabelText('Confirma la contraseña'), 'otra');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar contraseña' }));

    expect(await screen.findByText('La contraseña debe tener al menos 8 caracteres')).toBeInTheDocument();
    expect(mock).not.toHaveBeenCalled();
  });

  it('si el enlace venció, lo dice y ofrece pedir otro', async () => {
    fetchFalso({
      'POST /auth/restablecer-contrasena': () => ({
        status: 400,
        body: { statusCode: 400, message: 'El enlace no es válido o ya venció' },
      }),
    });
    renderizar('/restablecer-contrasena?token=viejo');

    await userEvent.type(screen.getByLabelText('Contraseña nueva'), 'nueva-clave-1');
    await userEvent.type(screen.getByLabelText('Confirma la contraseña'), 'nueva-clave-1');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar contraseña' }));

    expect(await screen.findByRole('heading', { name: 'El enlace ya no sirve' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Pedir un enlace nuevo' })).toBeInTheDocument();
  });

  it('sin token, ofrece pedir un enlace nuevo', () => {
    renderizar('/restablecer-contrasena');
    expect(screen.getByRole('link', { name: 'Pedir un enlace nuevo' })).toBeInTheDocument();
  });
});
