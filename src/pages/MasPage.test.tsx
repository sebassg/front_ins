import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Rutas } from '../App';
import type { Rol } from '../api/tipos';
import { guardarSesion } from '../api/sesion-storage';
import { AuthProvider } from '../auth/AuthProvider';
import { fetchFalso, tokenFalso } from '../test/fetch-falso';

function conSesion(rol: Rol, ruta = '/mas') {
  const usuario = { uuid: 'u-1', nombres: 'Patricia', apellidos: 'Soto', rol };
  guardarSesion({ refreshToken: 'r-1', usuario });
  fetchFalso({
    'POST /auth/renovar': () => ({
      status: 200,
      body: { accessToken: tokenFalso({ rol }), refreshToken: 'r-2' },
    }),
    'GET /usuarios/yo': () => ({
      status: 200,
      body: {
        ...usuario,
        tipoDocumento: 'CC',
        numeroDocumento: '1000000001',
        correo: 'patricia@example.com',
        estado: 'ACTIVO',
      },
    }),
  });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[ruta]}>
        <AuthProvider>
          <Rutas />
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('pantalla «Más» (Figma «Más → Grupos», D-29)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('el administrativo encuentra ahí lo que no cabe en la barra', async () => {
    conSesion('ADMINISTRATIVO');

    const lista = await screen.findByRole('list', { name: 'Más opciones' });
    expect(lista).toHaveTextContent(
      /Mi cuenta.*Patricia Soto · .*Grupos.*Excepciones.*Restricciones.*Bitácora.*Cerrar sesión/,
    );
    expect(await screen.findByText('Más', { selector: '.barra__titulo' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Volver' })).not.toBeInTheDocument();
    expect(await screen.findByText('patricia@example.com')).toBeInTheDocument();
  });

  it('una sección abierta desde «Más» deja «Más» marcado y vuelve a «Más»', async () => {
    conSesion('ADMINISTRATIVO');

    await userEvent.click(await screen.findByRole('link', { name: /Bitácora/ }));

    expect(await screen.findByText('Esta sección llega con HU22.')).toBeInTheDocument();
    const menu = screen.getByRole('navigation', { name: 'Menú principal' });
    expect(within(menu).getByRole('link', { name: /Más/ })).toHaveClass('navegacion__item--activo');

    await userEvent.click(screen.getByRole('button', { name: 'Volver' }));
    expect(await screen.findByRole('list', { name: 'Más opciones' })).toBeInTheDocument();
  });

  it('el acudiente solo ve su cuenta y el cierre de sesión', async () => {
    conSesion('ACUDIENTE');

    const lista = await screen.findByRole('list', { name: 'Más opciones' });
    expect(within(lista).getAllByRole('listitem')).toHaveLength(2);
    expect(lista).not.toHaveTextContent(/Bitácora|Restricciones|Excepciones|Grupos/);
  });
});
