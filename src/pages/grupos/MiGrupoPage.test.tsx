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

  it('con un cambio puntual para hoy, dice la hora nueva y no la habitual (RN-S54)', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-11T15:00:00Z')); // viernes en Bogotá
    const cambio = {
      cambio: 'c-1',
      fecha: '2026-12-11',
      hora: '10:30',
      horaAnterior: '11:00',
      motivo: 'REUNION_DOCENTES',
      detalle: null,
      autor: 'Ana María Restrepo',
    };
    fetchFalso({
      ...rutaRenovar,
      'GET /grupos': () => ({ status: 200, body: [grupos[0]] }),
      'GET /grupos/1': () => ({ status: 200, body: { ...detalleA, proximosCambios: [cambio] } }),
    });
    renderizarConSesion('/grupo', 'DOCENTE');

    expect(await screen.findByText('Hoy, viernes, salen a las 10:30')).toBeInTheDocument();
  });

  it('sin grupo asignado, lo dice', async () => {
    fetchFalso({ ...rutaRenovar, 'GET /grupos': () => ({ status: 200, body: [] }) });
    renderizarConSesion('/grupo', 'DOCENTE');

    expect(await screen.findByText('Aún no tienes un grupo asignado')).toBeInTheDocument();
  });
});
