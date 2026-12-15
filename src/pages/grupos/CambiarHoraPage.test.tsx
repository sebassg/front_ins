import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CambioPuntual } from '../../api/tipos';
import { cuerpo, fetchFalso } from '../../test/fetch-falso';
import { detalleA, detalleB, grupos, paginaDocentes } from '../../test/datos-grupos';
import { renderizarConSesion, rutaRenovar } from '../../test/renderizar';

// Lunes 14 de diciembre de 2026, a media mañana en Bogotá.
const AHORA = new Date('2026-12-14T15:00:00Z');

const festividad: CambioPuntual = {
  cambio: 'c-1',
  fecha: '2026-12-17',
  hora: '10:30',
  horaAnterior: '12:00',
  motivo: 'FESTIVIDAD',
  detalle: null,
  autor: 'Ana María Restrepo',
};

const rutasBase = {
  ...rutaRenovar,
  'GET /grupos': () => ({ status: 200, body: [grupos[0]] }),
  'GET /grupos/1': () => ({ status: 200, body: detalleA }),
  'GET /grupos/2': () => ({ status: 200, body: detalleB }),
  'GET /usuarios': () => ({ status: 200, body: paginaDocentes }),
};

const dia = (n: number) => screen.getByRole('button', { name: new RegExp(`\\b${n} de diciembre`) });

describe('cambiar la hora de unos días (HU23, flujo F7)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(AHORA);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('«Hora salida» muestra la hora de hoy, el horario semanal y los próximos cambios', async () => {
    fetchFalso({
      ...rutasBase,
      'GET /grupos/1': () => ({ status: 200, body: { ...detalleA, proximosCambios: [festividad] } }),
    });
    renderizarConSesion('/hora-salida', 'DOCENTE');

    const hoy = within(await screen.findByRole('region', { name: 'Hoy' }));
    expect(hoy.getByText('12:00')).toBeInTheDocument();
    expect(hoy.getByText('Horario semanal: L–J 12:00 · V 11:00')).toBeInTheDocument();
    const proximos = within(screen.getByRole('region', { name: 'Próximos cambios' }));
    expect(proximos.getByText('jue 17 dic · 10:30')).toBeInTheDocument();
    expect(proximos.getByText('Festividad · Ana María Restrepo')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '◷ Cambiar la hora de unos días' })).toHaveAttribute(
      'href',
      '/hora-salida/1/cambiar',
    );
  });

  it('HU23-E1: la titular elige dos días, la hora y el motivo, y avisa a las familias', async () => {
    const { llamadas } = fetchFalso({
      ...rutasBase,
      'POST /grupos/1/cambios-hora': () => ({
        status: 201,
        body: {
          cambio: 'c-2',
          dias: [
            { fecha: '2026-12-17', horaAnterior: '12:00', hora: '10:30' },
            { fecha: '2026-12-18', horaAnterior: '11:00', hora: '10:30' },
          ],
          avisados: 23,
        },
      }),
    });
    renderizarConSesion('/hora-salida/1/cambiar', 'DOCENTE');

    await screen.findByRole('region', { name: 'Elige uno o varios días' });
    await userEvent.click(dia(17));
    await userEvent.click(dia(18));
    expect(screen.getByText('2 días · jue 17 dic y vie 18 dic')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }));

    await userEvent.type(screen.getByLabelText('Nueva hora de salida *'), '10:30');
    await userEvent.selectOptions(screen.getByLabelText('Motivo *'), 'FESTIVIDAD');
    const dias = within(screen.getByRole('region', { name: 'Días que cambian' }));
    expect(dias.getByText('vie 18 dic')).toBeInTheDocument();
    expect(dias.getByText('11:00')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Notificar a los acudientes' }));

    expect(await screen.findByText('Cambio notificado')).toBeInTheDocument();
    expect(screen.getByText(/Se avisó por correo a 23 personas/)).toBeInTheDocument();
    expect(cuerpo(llamadas.find((l) => l.clave === 'POST /grupos/1/cambios-hora')!.init)).toEqual({
      fechas: ['2026-12-17', '2026-12-18'],
      hora: '10:30',
      motivo: 'FESTIVIDAD',
    });
  });

  it('HU23-E2: no deja elegir días pasados ni sin clase, y pide al menos un día', async () => {
    fetchFalso(rutasBase);
    renderizarConSesion('/hora-salida/1/cambiar', 'DOCENTE');

    await screen.findByRole('region', { name: 'Elige uno o varios días' });
    expect(dia(11)).toBeDisabled(); // viernes pasado
    expect(dia(14)).toBeEnabled(); // hoy
    expect(dia(19)).toBeDisabled(); // sábado sin clase
    expect(dia(20)).toBeDisabled(); // domingo
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }));

    expect(screen.getByText('Elige al menos un día.')).toBeInTheDocument();
  });

  it('HU23-E2: la misma hora de ese día y el motivo vacío se dicen antes de enviar', async () => {
    const { llamadas } = fetchFalso(rutasBase);
    renderizarConSesion('/hora-salida/1/cambiar', 'DOCENTE');

    await screen.findByRole('region', { name: 'Elige uno o varios días' });
    await userEvent.click(dia(18));
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    await userEvent.click(screen.getByRole('button', { name: 'Notificar a los acudientes' }));
    expect(await screen.findByLabelText('Motivo *')).toHaveAccessibleDescription('Indica el motivo del cambio.');

    await userEvent.type(screen.getByLabelText('Nueva hora de salida *'), '11:00');
    await userEvent.selectOptions(screen.getByLabelText('Motivo *'), 'OTRO');
    await userEvent.type(screen.getByLabelText('Describe el motivo *'), 'Simulacro de evacuación');
    await userEvent.click(screen.getByRole('button', { name: 'Notificar a los acudientes' }));

    expect(await screen.findByLabelText('Nueva hora de salida *')).toHaveAccessibleDescription(
      'Esa ya es la hora de salida del grupo ese día (vie 18 dic).',
    );
    expect(llamadas.some((l) => l.clave === 'POST /grupos/1/cambios-hora')).toBe(false);
  });

  it('un cambio para hoy avisa que es urgente', async () => {
    fetchFalso(rutasBase);
    renderizarConSesion('/hora-salida/1/cambiar', 'DOCENTE');

    await screen.findByRole('region', { name: 'Elige uno o varios días' });
    await userEvent.click(dia(14));
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }));

    expect(screen.getByText('El aviso es para hoy')).toBeInTheDocument();
  });

  it('HU23-E4: el personal administrativo lo hace desde el grupo, aunque no tenga titular', async () => {
    fetchFalso(rutasBase);
    renderizarConSesion('/grupos/2');

    await userEvent.click(await screen.findByRole('link', { name: '◷ Cambiar la hora de unos días' }));

    expect(await screen.findByRole('region', { name: 'Elige uno o varios días' })).toBeInTheDocument();
  });

  it('HU23-E4: una docente que no es la titular no llega al grupo', async () => {
    fetchFalso({
      ...rutasBase,
      'GET /grupos/2': () => ({ status: 403, body: { statusCode: 403, message: 'No tiene permisos para esta función' } }),
    });
    renderizarConSesion('/hora-salida/2/cambiar', 'DOCENTE');

    expect(await screen.findByText('No tiene permisos para esta función')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Elige uno o varios días' })).not.toBeInTheDocument();
  });
});
