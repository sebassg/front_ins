import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cuerpo, fetchFalso } from '../../test/fetch-falso';
import { ANA, CARLOS, LILIANA, grupos, paginaDocentes } from '../../test/datos-grupos';
import { renderizarConSesion, rutaRenovar } from '../../test/renderizar';

const rutasBase = {
  ...rutaRenovar,
  'GET /grupos': () => ({ status: 200, body: grupos }),
  'GET /usuarios': () => ({ status: 200, body: paginaDocentes }),
};

const crear = () => screen.getByRole('button', { name: 'Crear grupo' });
const hora = (dia: string) => screen.getByLabelText(`Hora de salida del ${dia}`);

async function escribirHora(dia: string, valor: string) {
  await userEvent.clear(hora(dia));
  await userEvent.type(hora(dia), valor);
}

describe('nuevo grupo (HU36, flujo F6)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('HU36-E1: copia la hora del lunes, ajusta el viernes, elige la titular y crea el grupo', async () => {
    const { llamadas } = fetchFalso({
      ...rutasBase,
      'POST /grupos': ({ body }) => {
        const enviado = JSON.parse(String(body)) as { nombre: string };
        return { status: 201, body: { ...grupos[0], id: '3', nombre: enviado.nombre } };
      },
    });
    renderizarConSesion('/grupos/nuevo');

    await userEvent.type(await screen.findByLabelText('Nombre del grupo *'), '  Transición   C ');
    await escribirHora('lunes', '12:00');
    await userEvent.click(screen.getByRole('button', { name: '⧉ Misma hora todos los días (12:00)' }));
    await escribirHora('viernes', '11:00');
    expect(screen.getByText('Resumen: L–J 12:00 · V 11:00')).toBeInTheDocument();

    await userEvent.click(await screen.findByLabelText(/Carlos Ríos/));
    await userEvent.click(crear());

    expect(await screen.findByText('Transición C creado')).toBeInTheDocument();
    const envio = llamadas.find((l) => l.clave === 'POST /grupos')!;
    expect(cuerpo(envio.init)).toEqual({
      nombre: 'Transición C',
      horario: [
        { dia: 1, hora: '12:00' },
        { dia: 2, hora: '12:00' },
        { dia: 3, hora: '12:00' },
        { dia: 4, hora: '12:00' },
        { dia: 5, hora: '11:00' },
      ],
      docenteUuid: CARLOS.uuid,
    });
  });

  it('HU32-E2: solo se puede elegir una cuenta docente activa, y la titular es opcional', async () => {
    const { llamadas } = fetchFalso({
      ...rutasBase,
      'POST /grupos': () => ({ status: 201, body: { ...grupos[1], id: '3', nombre: 'Jardín B' } }),
    });
    renderizarConSesion('/grupos/nuevo');

    const liliana = await screen.findByLabelText(/Liliana Gaviria Ochoa/);
    expect(liliana).toBeDisabled();
    expect(screen.getByText('Cuenta pendiente de activación')).toBeInTheDocument();
    // Ana ya es titular de Transición A: se puede elegir, pero se dice.
    expect(screen.getByLabelText(/Ana María Restrepo/)).toBeEnabled();
    expect(screen.getByText('Titular de Transición A')).toBeInTheDocument();
    // La administrativa no aparece entre las titulares posibles.
    expect(screen.queryByLabelText(/Patricia Soto/)).not.toBeInTheDocument();
    expect(LILIANA.estado).toBe('PENDIENTE_ACTIVACION');
    expect(ANA.estado).toBe('ACTIVO');

    await userEvent.type(screen.getByLabelText('Nombre del grupo *'), 'Jardín B');
    for (const dia of ['lunes', 'martes', 'miércoles', 'jueves', 'viernes']) await escribirHora(dia, '17:30');
    await userEvent.click(crear());

    expect(await screen.findByText('Jardín B creado')).toBeInTheDocument();
    const envio = llamadas.find((l) => l.clave === 'POST /grupos')!;
    expect(cuerpo(envio.init)).not.toHaveProperty('docenteUuid');
  });

  it('HU36-E2: rechaza un nombre que ya usa otro grupo', async () => {
    fetchFalso({
      ...rutasBase,
      'POST /grupos': () => ({
        status: 409,
        body: { statusCode: 409, message: 'Ya hay un grupo con ese nombre', campo: 'nombre' },
      }),
    });
    renderizarConSesion('/grupos/nuevo');

    await userEvent.type(await screen.findByLabelText('Nombre del grupo *'), 'transición a');
    for (const dia of ['lunes', 'martes', 'miércoles', 'jueves', 'viernes']) await escribirHora(dia, '12:00');
    await userEvent.click(crear());

    expect(await screen.findByLabelText('Nombre del grupo *')).toHaveAccessibleDescription(
      'Ya hay un grupo con ese nombre',
    );
    expect(screen.getByText('Revisa 1 dato')).toBeInTheDocument();
  });

  it('HU36-E3: cada día marcado sin hora dice su propio error', async () => {
    const { llamadas } = fetchFalso(rutasBase);
    renderizarConSesion('/grupos/nuevo');

    await userEvent.type(await screen.findByLabelText('Nombre del grupo *'), 'Transición C');
    await escribirHora('lunes', '12:00');
    await escribirHora('martes', '12:00');
    await escribirHora('jueves', '12:00');
    await escribirHora('viernes', '11:00');
    await userEvent.click(crear());

    expect(await screen.findByLabelText('Hora de salida del miércoles')).toHaveAccessibleDescription(
      'Indica la hora de salida del día.',
    );
    expect(hora('lunes')).not.toHaveAccessibleDescription();
    expect(llamadas.some((l) => l.clave === 'POST /grupos')).toBe(false);
  });

  it('HU36-E3: sin ningún día de clase no se puede crear', async () => {
    const { llamadas } = fetchFalso(rutasBase);
    renderizarConSesion('/grupos/nuevo');

    await userEvent.type(await screen.findByLabelText('Nombre del grupo *'), 'Transición C');
    const semana = within(screen.getByRole('group', { name: 'Días de clase y hora de salida *' }));
    for (const dia of ['Lun', 'Mar', 'Mié', 'Jue', 'Vie']) {
      await userEvent.click(semana.getByRole('checkbox', { name: dia }));
    }
    expect(semana.getAllByText('Sin clase')).toHaveLength(6);
    await userEvent.click(crear());

    expect(await screen.findByText('Marca al menos un día de clase.')).toBeInTheDocument();
    expect(llamadas.some((l) => l.clave === 'POST /grupos')).toBe(false);
  });
});
