import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fichaCuenta, UUID_CUENTA } from '../../test/datos-cuentas';
import { cuerpo, fetchFalso } from '../../test/fetch-falso';
import { renderizarConSesion, rutaRenovar } from '../../test/renderizar';

describe('ficha de una cuenta del personal (HU29-E2)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('sin activar: dice quién la creó y permite reenviar el enlace (HU33-E2)', async () => {
    const { llamadas } = fetchFalso({
      ...rutaRenovar,
      [`GET /usuarios/${UUID_CUENTA}`]: () => ({ status: 200, body: fichaCuenta }),
      'POST /auth/reenviar-activacion': () => ({ status: 202, body: { mensaje: 'ok' } }),
    });
    renderizarConSesion(`/cuentas/${UUID_CUENTA}`);

    expect(await screen.findByText('Aún no activa su cuenta')).toBeInTheDocument();
    expect(screen.getByText('lgaviria')).toBeInTheDocument();
    expect(screen.getByText(/Patricia Soto ·/)).toBeInTheDocument();
    expect(screen.getByText('Sin activar')).toBeInTheDocument();
    expect(screen.getByText('Sin definir')).toBeInTheDocument();
    expect(screen.getByText('nunca')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Reenviar enlace de activación' }));

    expect(await screen.findByText('Enlace reenviado')).toBeInTheDocument();
    const envio = llamadas.find((l) => l.clave === 'POST /auth/reenviar-activacion')!;
    expect(cuerpo(envio.init)).toEqual({ numeroDocumento: '43512778' });
  });

  it('activa: no ofrece reenviar el enlace', async () => {
    fetchFalso({
      ...rutaRenovar,
      [`GET /usuarios/${UUID_CUENTA}`]: () => ({
        status: 200,
        body: { ...fichaCuenta, estado: 'ACTIVO', activada: true },
      }),
    });
    renderizarConSesion(`/cuentas/${UUID_CUENTA}`);

    expect(await screen.findByText('Activa')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Reenviar enlace de activación' }),
    ).not.toBeInTheDocument();
  });

  it('una cuenta que no existe lleva de vuelta al listado', async () => {
    fetchFalso({
      ...rutaRenovar,
      [`GET /usuarios/${UUID_CUENTA}`]: () => ({
        status: 404,
        body: { statusCode: 404, message: 'Usuario no encontrado' },
      }),
    });
    renderizarConSesion(`/cuentas/${UUID_CUENTA}`);

    expect(await screen.findByText('Usuario no encontrado')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver a Cuentas' })).toHaveAttribute('href', '/cuentas');
  });
});
