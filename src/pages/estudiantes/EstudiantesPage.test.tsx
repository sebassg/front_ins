import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchFalso } from '../../test/fetch-falso';
import { grupos } from '../../test/datos-estudiantes';
import { renderizarConSesion, rutaRenovar } from '../../test/renderizar';

const pagina = {
  total: 2,
  estudiantes: [
    {
      uuid: 'e-1',
      numeroDocumento: '1090447112',
      nombres: 'Sofía',
      apellidos: 'Ramírez Gómez',
      estado: 'ACTIVO',
      grupo: 'Transición A',
      acudienteTitular: 'Marta L. Gómez Peláez',
    },
    {
      uuid: 'e-2',
      numeroDocumento: '1090447113',
      nombres: 'Mateo',
      apellidos: 'Castaño Ruiz',
      estado: 'RETIRADO',
      grupo: null,
      acudienteTitular: null,
    },
  ],
};

describe('listado de estudiantes (HU02-E1)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('el personal administrativo entra al listado con su menú', async () => {
    fetchFalso({ ...rutaRenovar, 'GET /estudiantes': () => ({ status: 200, body: pagina }) });
    renderizarConSesion('/');

    const lista = await screen.findByRole('list', { name: 'Estudiantes' });
    const filas = within(lista).getAllByRole('link');
    expect(filas[0]).toHaveTextContent('Sofía Ramírez Gómez');
    expect(filas[0]).toHaveTextContent('Transición A · Marta L. Gómez Peláez');
    expect(filas[0]).toHaveTextContent('Activa');
    expect(filas[0]).toHaveAttribute('href', '/estudiantes/e-1');
    expect(filas[1]).toHaveTextContent('Sin grupo · Sin acudiente titular');
    expect(filas[1]).toHaveTextContent('Retirada');

    const menu = screen.getByRole('navigation', { name: 'Menú principal' });
    expect(menu).toHaveTextContent(/Estudiantes.*Cuentas.*Más/);
    expect(menu).not.toHaveTextContent('Inicio');
  });

  it('busca por nombre o documento', async () => {
    const { llamadas } = fetchFalso({
      ...rutaRenovar,
      'GET /estudiantes': ({ url }) => ({
        status: 200,
        body: url.includes('buscar=') ? { total: 0, estudiantes: [] } : pagina,
      }),
    });
    renderizarConSesion('/estudiantes');
    await screen.findByRole('list', { name: 'Estudiantes' });

    await userEvent.type(screen.getByLabelText('Buscar por nombre o documento'), 'Lopera');

    expect(await screen.findByText('No hay estudiantes que coincidan con «Lopera».')).toBeInTheDocument();
    const busqueda = llamadas.filter((l) => l.clave.startsWith('GET /estudiantes?'));
    expect(busqueda.at(-1)!.clave).toBe('GET /estudiantes?pagina=1&porPagina=20&buscar=Lopera');
  });

  it('dice el total y filtra por grupo', async () => {
    const { llamadas } = fetchFalso({
      ...rutaRenovar,
      'GET /grupos': () => ({ status: 200, body: grupos }),
      'GET /estudiantes': ({ url }) => ({
        status: 200,
        body: url.includes('grupoId=1') ? { total: 1, estudiantes: [pagina.estudiantes[0]] } : pagina,
      }),
    });
    renderizarConSesion('/estudiantes');
    expect(await screen.findByText('2 estudiantes')).toBeInTheDocument();

    await screen.findByRole('option', { name: 'Transición A' });
    await userEvent.selectOptions(screen.getByLabelText('Filtrar por grupo'), 'Transición A');

    expect(await screen.findByText('1 estudiante en ese grupo')).toBeInTheDocument();
    expect(llamadas.at(-1)!.clave).toBe('GET /estudiantes?pagina=1&porPagina=20&grupoId=1');
  });

  it('la barra superior dice quién inició sesión (HU27-E1)', async () => {
    fetchFalso({ ...rutaRenovar, 'GET /estudiantes': () => ({ status: 200, body: pagina }) });
    renderizarConSesion('/estudiantes');

    await screen.findByRole('list', { name: 'Estudiantes' });
    expect(within(screen.getByRole('banner')).getByText('Patricia Soto')).toBeInTheDocument();
  });

  it('lleva al registro de un estudiante', async () => {
    fetchFalso({
      ...rutaRenovar,
      'GET /estudiantes': () => ({ status: 200, body: pagina }),
      'GET /grupos': () => ({ status: 200, body: grupos }),
    });
    renderizarConSesion('/estudiantes');

    await userEvent.click(await screen.findByRole('link', { name: 'Registrar estudiante' }));

    expect(await screen.findByText('Nuevo estudiante')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Menú principal' })).not.toBeInTheDocument();
  });

  it('otro rol no entra a estudiantes y se le dice por qué (HU02-E4, HU27-E2)', async () => {
    fetchFalso({ ...rutaRenovar });
    renderizarConSesion('/estudiantes', 'DOCENTE');

    const menu = await screen.findByRole('navigation', { name: 'Menú principal' });
    expect(menu).toHaveTextContent(/Escanear.*Mi grupo/);
    // La redirección a la entrada pinta el aviso después del menú: hay que esperarlo.
    expect(await screen.findByRole('alert')).toHaveTextContent('No tiene permisos para esta función');
    expect(screen.queryByText('Buscar por nombre o documento')).not.toBeInTheDocument();
  });

  it('la denegación sigue visible cuando la entrada redirige al listado (HU27-E2)', async () => {
    fetchFalso({ ...rutaRenovar, 'GET /estudiantes': () => ({ status: 200, body: pagina }) });
    renderizarConSesion('/pase');

    expect(await screen.findByRole('list', { name: 'Estudiantes' })).toBeInTheDocument();
    expect(await screen.findByRole('alert')).toHaveTextContent('No tiene permisos para esta función');
  });
});
