import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cuentas } from '../../test/datos-cuentas';
import { fetchFalso } from '../../test/fetch-falso';
import { renderizarConSesion, rutaRenovar } from '../../test/renderizar';

describe('Cuentas (HU29-E1, flujo F8)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('lista el personal con su rol y si ya activó la cuenta', async () => {
    fetchFalso({
      ...rutaRenovar,
      'GET /usuarios': () => ({ status: 200, body: { total: 3, usuarios: cuentas } }),
    });
    renderizarConSesion('/cuentas');

    const lista = within(await screen.findByRole('list', { name: 'Cuentas del personal' }));
    const liliana = lista.getByRole('link', { name: /Liliana Gaviria Ochoa/ });
    expect(liliana).toHaveAttribute('href', `/cuentas/${cuentas[1].uuid}`);
    expect(liliana).toHaveTextContent('Docente');
    expect(liliana).toHaveTextContent('Sin activar');
    expect(liliana).toHaveTextContent('CC 43.512.778');
    expect(liliana).toHaveTextContent('Último ingreso: nunca');
    expect(screen.getByRole('status')).toHaveTextContent('3 cuentas');
    expect(lista.getByRole('link', { name: /Patricia Soto/ })).toHaveTextContent(
      'Personal administrativo',
    );
    expect(screen.getByRole('link', { name: '⊕ Nueva cuenta' })).toHaveAttribute(
      'href',
      '/cuentas/nueva',
    );
  });

  it('busca por nombre o documento', async () => {
    const { llamadas } = fetchFalso({
      ...rutaRenovar,
      'GET /usuarios': ({ url }) => ({
        status: 200,
        body: url.includes('buscar=lili')
          ? { total: 1, usuarios: [cuentas[1]] }
          : { total: 3, usuarios: cuentas },
      }),
    });
    renderizarConSesion('/cuentas');
    await screen.findByRole('list', { name: 'Cuentas del personal' });

    await userEvent.type(screen.getByLabelText('Buscar por nombre o documento'), 'lili');

    await vi.waitFor(() =>
      expect(llamadas.some((l) => l.clave.includes('buscar=lili'))).toBe(true),
    );
    expect(await screen.findAllByRole('link', { name: /Gaviria/ })).toHaveLength(1);
  });

  it('filtra por rol y por estado, junto con la búsqueda', async () => {
    const { llamadas } = fetchFalso({
      ...rutaRenovar,
      'GET /usuarios': ({ url }) => ({
        status: 200,
        body: url.includes('estado=PENDIENTE_ACTIVACION')
          ? { total: 1, usuarios: [cuentas[1]] }
          : { total: 3, usuarios: cuentas },
      }),
    });
    renderizarConSesion('/cuentas');
    await screen.findByRole('list', { name: 'Cuentas del personal' });

    await userEvent.selectOptions(screen.getByLabelText('Filtrar por rol'), 'Docente');
    await userEvent.selectOptions(screen.getByLabelText('Filtrar por estado'), 'Sin activar');
    await userEvent.type(screen.getByLabelText('Buscar por nombre o documento'), 'lili');

    await vi.waitFor(() =>
      expect(
        llamadas.some((l) =>
          ['rol=DOCENTE', 'estado=PENDIENTE_ACTIVACION', 'buscar=lili'].every((q) => l.clave.includes(q)),
        ),
      ).toBe(true),
    );
    expect(await screen.findByText('1 cuenta con ese filtro')).toBeInTheDocument();

    await userEvent.selectOptions(screen.getByLabelText('Filtrar por estado'), 'Todos los estados');
    expect(await screen.findByText('3 cuentas con ese filtro')).toBeInTheDocument();
  });

  it('toma los filtros de la URL, ignora los que no existen y dice si no hay resultados', async () => {
    const { llamadas } = fetchFalso({
      ...rutaRenovar,
      'GET /usuarios': () => ({ status: 200, body: { total: 0, usuarios: [] } }),
    });
    renderizarConSesion('/cuentas?rol=RECTOR&estado=INACTIVO');

    expect(await screen.findByText('No hay cuentas con esos filtros.')).toBeInTheDocument();
    expect(screen.getByLabelText('Filtrar por estado')).toHaveValue('INACTIVO');
    expect(screen.getByLabelText('Filtrar por rol')).toHaveValue('');
    const pedido = llamadas.find((l) => l.clave.startsWith('GET /usuarios?'))!.clave;
    expect(pedido).toContain('estado=INACTIVO');
    expect(pedido).not.toContain('rol=');
  });

  it('HU29-E3: una docente no entra a Cuentas', async () => {
    fetchFalso({ ...rutaRenovar });
    renderizarConSesion('/cuentas', 'DOCENTE');

    expect(await screen.findByRole('alert')).toHaveTextContent('No tiene permisos para esta función');
    expect(screen.queryByRole('list', { name: 'Cuentas del personal' })).not.toBeInTheDocument();
  });
});
