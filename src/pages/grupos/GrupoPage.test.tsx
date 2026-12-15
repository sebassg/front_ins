import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cuerpo, fetchFalso } from '../../test/fetch-falso';
import { ANA, CARLOS, detalleA, detalleB, grupos, paginaDocentes } from '../../test/datos-grupos';
import { renderizarConSesion, rutaRenovar } from '../../test/renderizar';

const rutasBase = {
  ...rutaRenovar,
  'GET /grupos': () => ({ status: 200, body: grupos }),
  'GET /grupos/1': () => ({ status: 200, body: detalleA }),
  'GET /grupos/2': () => ({ status: 200, body: detalleB }),
  'GET /usuarios': () => ({ status: 200, body: paginaDocentes }),
};

describe('detalle del grupo (HU37-E2, HU38-E3)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('muestra titular, estudiantes, horario por día e historial con el relevo a nombre de quien lo hizo', async () => {
    fetchFalso(rutasBase);
    renderizarConSesion('/grupos/1');

    expect(await screen.findByText('Ana María Restrepo')).toBeInTheDocument();
    expect(screen.getByText('23 activos')).toBeInTheDocument();
    const horario = within(screen.getByRole('region', { name: 'Horario semanal · hora de salida' }));
    expect(horario.getByText('11:00')).toBeInTheDocument();
    expect(horario.getAllByText('12:00')).toHaveLength(4);
    expect(horario.getByText('—')).toBeInTheDocument();

    const historial = within(screen.getByRole('region', { name: 'HISTORIAL DEL GRUPO' }));
    expect(historial.getByText('Relevo de la docente titular')).toBeInTheDocument();
    expect(
      await historial.findByText('Patricia Soto (Personal administrativo) · Carlos Ríos → Ana María Restrepo'),
    ).toBeInTheDocument();
    expect(historial.getByText('Grupo creado')).toBeInTheDocument();
  });

  it('HU32-E1: un grupo sin titular lo dice y ofrece asignarla', async () => {
    fetchFalso(rutasBase);
    renderizarConSesion('/grupos/2');

    expect(await screen.findByText('Sin docente titular')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Asignar docente titular' })).toHaveAttribute(
      'href',
      '/grupos/2/titular',
    );
  });

  it('un grupo que no existe se dice, con salida al listado', async () => {
    fetchFalso({
      ...rutasBase,
      'GET /grupos/99': () => ({ status: 404, body: { statusCode: 404, message: 'El grupo seleccionado no existe' } }),
    });
    renderizarConSesion('/grupos/99');

    expect(await screen.findByText('El grupo seleccionado no existe')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver a Grupos' })).toBeInTheDocument();
  });
});

describe('editar el grupo (HU38-E1, E2)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('HU38-E1: corrige el nombre y vuelve al detalle', async () => {
    const { llamadas } = fetchFalso({
      ...rutasBase,
      'PATCH /grupos/1': () => ({ status: 200, body: { ...detalleA, nombre: 'Transición A1' } }),
    });
    renderizarConSesion('/grupos/1/editar');

    const nombre = await screen.findByLabelText('Nombre del grupo *');
    await userEvent.clear(nombre);
    await userEvent.type(nombre, 'Transición A1');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(await screen.findByText('El grupo ahora se llama Transición A1')).toBeInTheDocument();
    expect(cuerpo(llamadas.find((l) => l.clave === 'PATCH /grupos/1')!.init)).toEqual({ nombre: 'Transición A1' });
  });

  it('HU38-E2: el horario semanal nuevo rige desde mañana', async () => {
    const nuevo = [1, 2, 3, 4, 5].map((dia) => ({ dia, hora: dia === 5 ? '10:30' : '12:00' }));
    const { llamadas } = fetchFalso({
      ...rutasBase,
      'PUT /grupos/1/horario': () => ({
        status: 200,
        body: { ...detalleA, horarioProgramado: { vigenteDesde: '2026-12-15', horario: nuevo } },
      }),
    });
    renderizarConSesion('/grupos/1/horario');

    expect(await screen.findByText('Rige desde mañana, todas las semanas')).toBeInTheDocument();
    const viernes = screen.getByLabelText('Hora de salida del viernes');
    expect(viernes).toHaveValue('11:00');
    await userEvent.clear(viernes);
    await userEvent.type(viernes, '10:30');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar horario' }));

    expect(
      await screen.findByText('Horario actualizado: L–J 12:00 · V 10:30, desde el martes 15 dic'),
    ).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Desde el martes 15 dic' })).toBeInTheDocument();
    expect(cuerpo(llamadas.find((l) => l.clave === 'PUT /grupos/1/horario')!.init)).toEqual({ horario: nuevo });
  });

  it('HU38-E2: guardar el mismo horario se rechaza junto al horario', async () => {
    fetchFalso({
      ...rutasBase,
      'PUT /grupos/1/horario': () => ({
        status: 400,
        body: { statusCode: 400, message: 'Ese ya es el horario del grupo', campo: 'horario' },
      }),
    });
    renderizarConSesion('/grupos/1/horario');

    await userEvent.click(await screen.findByRole('button', { name: 'Guardar horario' }));

    expect(await screen.findByText('Ese ya es el horario del grupo')).toBeInTheDocument();
  });
});

describe('docente titular (HU32)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('HU32-E3: releva a la titular y lo confirma en el detalle', async () => {
    const { llamadas } = fetchFalso({
      ...rutasBase,
      'PATCH /grupos/1/docente': () => ({
        status: 200,
        body: { ...detalleA, docente: { uuid: CARLOS.uuid, nombres: 'Carlos', apellidos: 'Ríos' } },
      }),
    });
    renderizarConSesion('/grupos/1/titular');

    expect(await screen.findByLabelText(/Ana María Restrepo/)).toBeChecked();
    expect(screen.getByRole('button', { name: 'Asignar docente titular' })).toBeDisabled();
    await userEvent.click(screen.getByLabelText(/Carlos Ríos/));
    await userEvent.click(screen.getByRole('button', { name: 'Asignar a Carlos Ríos' }));

    expect(await screen.findByText('Carlos Ríos es la docente titular de Transición A')).toBeInTheDocument();
    expect(cuerpo(llamadas.find((l) => l.clave === 'PATCH /grupos/1/docente')!.init)).toEqual({
      docenteUuid: CARLOS.uuid,
    });
    expect(ANA.rol).toBe('DOCENTE');
  });

  it('HU32-E2: si la cuenta dejó de ser elegible, el rechazo de la API se muestra junto a la lista', async () => {
    fetchFalso({
      ...rutasBase,
      'PATCH /grupos/2/docente': () => ({
        status: 400,
        body: {
          statusCode: 400,
          message: 'La titular de un grupo debe ser una cuenta docente activa',
          campo: 'docenteUuid',
        },
      }),
    });
    renderizarConSesion('/grupos/2/titular');

    await userEvent.click(await screen.findByLabelText(/Carlos Ríos/));
    await userEvent.click(screen.getByRole('button', { name: 'Asignar a Carlos Ríos' }));

    expect(
      await screen.findByText('La titular de un grupo debe ser una cuenta docente activa'),
    ).toBeInTheDocument();
  });
});
