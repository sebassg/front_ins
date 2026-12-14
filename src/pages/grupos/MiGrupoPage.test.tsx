import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchFalso } from '../../test/fetch-falso';
import { detalleA, grupos } from '../../test/datos-grupos';
import { renderizarConSesion, rutaRenovar } from '../../test/renderizar';

describe('Mi grupo de la docente (HU37-E3)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('muestra su grupo en lectura, con la hora de hoy y sin opciones de edición', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-11T15:00:00Z')); // viernes en Bogotá
    fetchFalso({
      ...rutaRenovar,
      'GET /grupos': () => ({ status: 200, body: [grupos[0]] }),
      'GET /grupos/1': () => ({ status: 200, body: detalleA }),
    });
    renderizarConSesion('/grupo', 'DOCENTE');

    expect(await screen.findByRole('heading', { name: 'Transición A' })).toBeInTheDocument();
    expect(screen.getByText('Hoy, viernes, salen a las 11:00')).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Estudiantes' })).getByText('Pepito Pérez')).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('link', { name: /Cambiar/ })).toBeNull();
  });

  it('sin grupo asignado, lo dice', async () => {
    fetchFalso({ ...rutaRenovar, 'GET /grupos': () => ({ status: 200, body: [] }) });
    renderizarConSesion('/grupo', 'DOCENTE');

    expect(await screen.findByText('Aún no tienes un grupo asignado')).toBeInTheDocument();
  });
});
