import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { detalleA, grupos } from '../../test/datos-grupos';
import { LUZ, pase, salida, SOFIA, veredicto } from '../../test/datos-pases';
import { cuerpo, fetchFalso } from '../../test/fetch-falso';
import { renderizarConSesion, rutaRenovar } from '../../test/renderizar';

// jsdom no tiene cámara: el escáner se reemplaza por un botón que «lee» un código.
vi.mock('../../components/EscanerQR', () => ({
  EscanerQR: ({ onCodigo }: { onCodigo: (c: string) => void }) => (
    <button type="button" onClick={() => onCodigo(pase.codigo!)}>
      Simular lectura
    </button>
  ),
}));

const rutas = {
  ...rutaRenovar,
  'GET /grupos': () => ({ status: 200, body: [grupos[0]] }),
  'GET /grupos/1': () => ({ status: 200, body: detalleA }),
  'GET /entregas/grupo/1': () => ({ status: 200, body: salida }),
  'POST /entregas': () => ({
    status: 201,
    body: {
      uuid: 'x-1',
      momento: '2026-12-14T17:04:00Z',
      estudiante: SOFIA,
      adulto: 'Marta L. Gómez Peláez',
      tipo: 'TITULAR',
      manual: false,
    },
  }),
};
const validando = (...veredictos: object[]) => ({
  'POST /entregas/validar': () => ({ status: 200, body: veredictos }),
});
const escanear = async () => userEvent.click(await screen.findByRole('button', { name: 'Simular lectura' }));

describe('portería (HU06, flujo F4)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('HU06-E2: escanear, ver y confirmar', async () => {
    const { llamadas } = fetchFalso({ ...rutas, ...validando(veredicto) });
    renderizarConSesion('/', 'DOCENTE');
    await escanear();

    const dialogo = within(await screen.findByRole('alertdialog', { name: 'Autorizado' }));
    expect(dialogo.getByText('Marta L. Gómez Peláez')).toBeInTheDocument();
    expect(dialogo.getByText('CC 1.094.887.213')).toBeInTheDocument();
    expect(dialogo.getByText('Sofía Ramírez Gómez')).toBeInTheDocument();
    expect(llamadas.some((l) => l.clave === 'POST /entregas')).toBe(false);
    await userEvent.click(dialogo.getByRole('button', { name: 'Confirmar entrega' }));

    expect(await screen.findByText('Sofía Ramírez Gómez · salió a las 12:04')).toBeInTheDocument();
    expect(await screen.findByText('1 / 3')).toBeInTheDocument();
    expect(cuerpo(llamadas.find((l) => l.clave === 'POST /entregas')!.init)).toEqual({
      codigo: pase.codigo,
      estudianteUuid: SOFIA.uuid,
      documentoCotejado: false,
    });
    await userEvent.click(screen.getByRole('button', { name: '⊡ Escanear siguiente' }));
    expect(screen.getByRole('button', { name: 'Simular lectura' })).toBeInTheDocument();
  });

  const deTercero = { ...veredicto, tipo: 'TERCERO', adulto: LUZ, autorizo: 'Marta L. Gómez Peláez' };

  it('HU06-E3: con un tercero, entregar es afirmar que se cotejó el documento', async () => {
    const { llamadas } = fetchFalso({ ...rutas, ...validando(deTercero) });
    renderizarConSesion('/', 'DOCENTE');
    await escanear();

    await screen.findByRole('alertdialog', { name: 'Tercero autorizado' });
    expect(screen.getByText('CC 1.017.244.901')).toBeInTheDocument();
    expect(screen.getByText('Marta L. Gómez Peláez (titular)')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Documento verificado · Entregar' }));

    await screen.findByText(/salió a las/);
    expect(cuerpo(llamadas.find((l) => l.clave === 'POST /entregas')!.init)).toMatchObject({
      documentoCotejado: true,
    });
  });

  it('HU06-E3: si el documento no coincide, se bloquea la entrega', async () => {
    fetchFalso({ ...rutas, ...validando(deTercero) });
    renderizarConSesion('/', 'DOCENTE');
    await escanear();
    await userEvent.click(await screen.findByRole('button', { name: 'No coincide' }));

    expect(screen.getByRole('alertdialog', { name: 'No autorizado' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Confirmar entrega' })).toBeDisabled();
  });

  it.each([
    ['HU06-E4', 'PASE_USADO', 'Pase usado', 'Este pase ya se usó hoy a las 12:04'],
    ['HU06-E5', 'NO_AUTORIZADO', 'No autorizado', 'Este código no es un pase de la institución'],
    ['HU06-E6', 'VENCIDO', 'Vencido', 'Era válido para el viernes'],
    ['restricción', 'RESTRICCION', 'No entregar', 'No entregues al estudiante. Llama a coordinación'],
  ])('%s: bloquea, deja el botón deshabilitado y deriva a coordinación', async (_e, resultado, titulo, motivo) => {
    fetchFalso({ ...rutas, ...validando({ ...veredicto, resultado, motivo }) });
    renderizarConSesion('/', 'DOCENTE');
    await escanear();

    expect(await screen.findByRole('alertdialog', { name: titulo })).toHaveTextContent(motivo);
    expect(screen.getByRole('button', { name: 'Confirmar entrega' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Derivar a coordinación' }));
    expect(screen.getByText(/Acompaña al adulto a coordinación/)).toBeInTheDocument();
  });

  it('si otra persona entregó primero, muestra el veredicto nuevo en vez de un error', async () => {
    let usado = false;
    fetchFalso({
      ...rutas,
      'POST /entregas/validar': () => ({
        status: 200,
        body: [usado ? { ...veredicto, resultado: 'PASE_USADO', motivo: 'Este pase ya se usó hoy a las 12:04' } : veredicto],
      }),
      'POST /entregas': () => {
        usado = true;
        return { status: 409, body: { statusCode: 409, message: 'Este pase ya se usó', codigo: 'PASE_USADO' } };
      },
    });
    renderizarConSesion('/', 'DOCENTE');
    await escanear();
    await userEvent.click(await screen.findByRole('button', { name: 'Confirmar entrega' }));

    expect(await screen.findByRole('alertdialog', { name: 'Pase usado' })).toBeInTheDocument();
  });

  it('HU06-E8: digitar el documento; con hermanos, se elige a quién recoge', async () => {
    const mateo = { ...veredicto, manual: true, estudiante: { ...SOFIA, uuid: 'e-2', nombres: 'Mateo' } };
    const { llamadas } = fetchFalso({ ...rutas, ...validando({ ...veredicto, manual: true }, mateo) });
    renderizarConSesion('/', 'DOCENTE');

    await userEvent.click(await screen.findByRole('button', { name: 'Digitar documento' }));
    await userEvent.type(screen.getByLabelText('Número de documento del adulto'), '1.094.887.213');
    await userEvent.click(screen.getByRole('button', { name: 'Validar' }));
    await userEvent.click(await screen.findByRole('button', { name: /Mateo Ramírez Gómez/ }));
    expect(screen.getByText(/validado a mano/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar entrega' }));

    await screen.findByText(/salió a las/);
    expect(cuerpo(llamadas.find((l) => l.clave === 'POST /entregas')!.init)).toEqual({
      documento: '1094887213',
      estudianteUuid: 'e-2',
      documentoCotejado: false,
    });
  });

  it('sin conexión no hay veredicto: avisa que no se entregue', async () => {
    fetchFalso({ ...rutas, 'POST /entregas/validar': () => ({ status: 503 }) });
    renderizarConSesion('/', 'DOCENTE');
    await escanear();
    expect(await screen.findByText(/No entregues al estudiante hasta validarlo/)).toBeInTheDocument();
  });

  it('HU06-E1: «Mi grupo» muestra el avance y las novedades de cada estudiante', async () => {
    fetchFalso(rutas);
    renderizarConSesion('/grupo', 'DOCENTE');

    expect(await screen.findByText('1 / 3')).toBeInTheDocument();
    const lista = within(screen.getByRole('list', { name: 'Estudiantes' }));
    expect(lista.getByText('12:04 · Marta L. Gómez Peláez')).toBeInTheDocument();
    expect(lista.getByText('Tercero autorizado · Luz Dary Ruiz Ospina')).toBeInTheDocument();
    expect(lista.getByText('⊘ Restricción activa')).toBeInTheDocument();
  });
});
