import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchFalso } from '../../test/fetch-falso';
import { grupos } from '../../test/datos-grupos';
import { renderizarConSesion, rutaRenovar } from '../../test/renderizar';

describe('listado de grupos (HU37-E1)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('muestra horario resumido, titular y estudiantes activos, y marca el grupo sin titular', async () => {
    fetchFalso({ ...rutaRenovar, 'GET /grupos': () => ({ status: 200, body: grupos }) });
    renderizarConSesion('/grupos');

    const lista = within(await screen.findByRole('list', { name: 'Grupos' }));
    expect(lista.getByText('Transición A')).toBeInTheDocument();
    expect(lista.getByText('L–J 12:00 · V 11:00 · Ana María Restrepo · 23 estudiantes')).toBeInTheDocument();
    expect(lista.getByText('L–V 12:00 · Sin docente titular · 21 estudiantes')).toBeInTheDocument();
    expect(lista.getByText('Sin titular')).toBeInTheDocument();
    expect(lista.getByRole('link', { name: /Transición B/ })).toHaveAttribute('href', '/grupos/2');
  });

  it('se abre desde «Más»', async () => {
    fetchFalso({ ...rutaRenovar, 'GET /grupos': () => ({ status: 200, body: grupos }) });
    renderizarConSesion('/mas');

    await userEvent.click(await screen.findByRole('link', { name: /Grupos/ }));

    expect(await screen.findByRole('list', { name: 'Grupos' })).toBeInTheDocument();
  });

  it('la docente no entra al listado de la institución', async () => {
    fetchFalso({ ...rutaRenovar, 'GET /grupos': () => ({ status: 200, body: grupos }) });
    renderizarConSesion('/grupos', 'DOCENTE');

    expect(await screen.findByText('No tiene permisos para esta función')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Grupos' })).not.toBeInTheDocument();
  });
});
