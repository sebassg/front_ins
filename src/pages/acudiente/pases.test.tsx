import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { autorizacion, pase, SOFIA } from '../../test/datos-pases';
import { cuerpo, fetchFalso } from '../../test/fetch-falso';
import { renderizarConSesion, rutaRenovar } from '../../test/renderizar';

const conPases = (...pases: object[]) => ({
  ...rutaRenovar,
  'GET /pases/mios': () => ({ status: 200, body: pases }),
});

const fechas = Array.from({ length: 8 }, (_, i) => ({
  fecha: `2026-12-${14 + i}`,
  horaSalida: i === 5 || i === 6 ? null : '12:00',
  disponible: ![0, 5, 6].includes(i),
  motivo: i === 0 ? 'FUERA_DE_PLAZO' : i === 5 || i === 6 ? 'SIN_CLASE' : null,
}));
const rutaVentana = {
  'GET /autorizaciones/ventana': () => ({ status: 200, body: { dias: 7, horasAntes: 2, fechas } }),
};
const dia = (n: number) => screen.getByRole('button', { name: new RegExp(`\\b${n} de diciembre`) });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  // Lunes 14 de diciembre de 2026, 10:30 en Bogotá.
  vi.setSystemTime(new Date('2026-12-14T15:30:00Z'));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('mi pase (HU04)', () => {
  it('HU04-E1: del inicio al pase en un toque, con el código, el grupo y hasta cuándo sirve', async () => {
    fetchFalso(conPases(pase));
    renderizarConSesion('/', 'ACUDIENTE');

    expect(await screen.findByText('12:00')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: '◫ Ver mi pase de hoy' }));

    const tarjeta = within(await screen.findByRole('region', { name: 'Pase de Sofía Ramírez Gómez' }));
    expect(tarjeta.getByRole('img', { name: 'Código QR para retirar a Sofía' })).toBeInTheDocument();
    expect(tarjeta.getByText('Transición A')).toBeInTheDocument();
    expect(tarjeta.getByText('Vigente')).toBeInTheDocument();
    expect(tarjeta.getByText('13:00')).toBeInTheDocument();
    expect(screen.getByText(/Sube el brillo/)).toBeInTheDocument();
  });

  it.each([
    ['HU04-E2: vencido', { estado: 'VENCIDO' }, /Servía hasta las 13:00 de hoy/],
    ['HU04-E5: bloqueado, sin explicar la medida', { estado: 'BLOQUEADO', vigencia: null }, /Comunícate con coordinación/],
    ['sin clase', { estado: 'SIN_CLASE', vigencia: null }, /El próximo día de clase/],
    [
      'HU04-E3: usado, con la hora de la entrega como comprobante',
      { estado: 'USADO', entrega: { momento: '2026-12-14T17:04:00Z', adulto: 'Marta L. Gómez Peláez' } },
      /Sofía salió a las 12:04/,
    ],
  ])('%s: no muestra ningún código', async (_caso, cambios, texto) => {
    fetchFalso(conPases({ ...pase, codigo: null, ...cambios }));
    renderizarConSesion('/pase', 'ACUDIENTE');

    expect(await screen.findByText(texto)).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.queryByText(/judicial|custodia/i)).not.toBeInTheDocument();
  });

  it('HU04-E2: un pase de ayer que quedó abierto se ve vencido y lleva al de hoy', async () => {
    let respuesta = { ...pase, jornada: '2026-12-11' };
    fetchFalso({ ...rutaRenovar, 'GET /pases/mios': () => ({ status: 200, body: [respuesta] }) });
    renderizarConSesion('/pase', 'ACUDIENTE');

    expect(await screen.findByText(/Era para el viernes 11 de diciembre/)).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    respuesta = pase;
    await userEvent.click(screen.getByRole('button', { name: 'Ver el pase de hoy' }));
    expect(await screen.findByRole('img')).toBeInTheDocument();
  });

  it('HU04-E6: sin estudiantes activos, remite a la secretaría', async () => {
    fetchFalso(conPases());
    renderizarConSesion('/pase', 'ACUDIENTE');
    expect(await screen.findByText('No tienes estudiantes activos a tu cargo')).toBeInTheDocument();
  });
});

describe('autorizar a un tercero (HU05)', () => {
  it('HU05-E1 y E2: primero la fecha, dentro de la ventana, y luego la persona', async () => {
    const { llamadas } = fetchFalso({
      ...conPases(pase),
      ...rutaVentana,
      'POST /autorizaciones': () => ({
        status: 201,
        body: { autorizacion, docente: { nombre: 'Ana María Restrepo', avisada: true } },
      }),
    });
    renderizarConSesion('/autorizar/nueva', 'ACUDIENTE');

    await screen.findByRole('region', { name: 'Elige el día' });
    expect(dia(14)).toBeDisabled(); // hoy, a menos de 2 horas
    expect(dia(19)).toBeDisabled(); // sábado
    expect(dia(22)).toBeDisabled(); // más de 7 días
    expect(screen.getByText('Para hoy ya no puedes autorizar desde la aplicación')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(screen.getByText('Elige el día.')).toBeInTheDocument();

    await userEvent.click(dia(16));
    await userEvent.click(dia(17));
    expect(dia(16)).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(screen.getByText('Faltan 3 días')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Autorizar' }));
    expect(await screen.findByLabelText('Parentesco con el estudiante *')).toHaveAccessibleDescription(
      'Selecciona el parentesco con el estudiante.',
    );
    await userEvent.type(screen.getByLabelText('Nombres *'), 'Luz Dary');
    await userEvent.type(screen.getByLabelText('Apellidos *'), 'Ruiz Ospina');
    await userEvent.type(screen.getByLabelText('Número de documento *'), '1.017.244.901');
    await userEvent.selectOptions(screen.getByLabelText('Parentesco con el estudiante *'), 'TIO');
    await userEvent.type(screen.getByLabelText('Correo (opcional)'), 'luz');
    await userEvent.click(screen.getByRole('button', { name: 'Autorizar' }));
    expect(await screen.findByText('Revisa el correo: debe verse como nombre@correo.com.')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Correo (opcional)'), '@correo.com');
    await userEvent.click(screen.getByRole('button', { name: 'Autorizar' }));

    expect(await screen.findByText('Autorización registrada')).toBeInTheDocument();
    expect(screen.getByText('La docente ya fue notificada')).toBeInTheDocument();
    expect(cuerpo(llamadas.find((l) => l.clave === 'POST /autorizaciones')!.init)).toEqual({
      estudianteUuid: SOFIA.uuid,
      fecha: '2026-12-17',
      nombres: 'Luz Dary',
      apellidos: 'Ruiz Ospina',
      tipoDocumento: 'CC',
      numeroDocumento: '1017244901',
      parentesco: 'TIO',
      correo: 'luz@correo.com',
    });
  });

  it.each([
    ['el grupo no tiene titular', null, 'El grupo aún no tiene docente titular'],
    ['el correo no salió', { nombre: 'Ana María Restrepo', avisada: false }, 'No se pudo avisar a la docente por correo'],
  ])('HU05-E1: dice por qué no se avisó a la docente: %s', async (_caso, docente, titulo) => {
    const { llamadas } = fetchFalso({
      ...conPases(pase),
      ...rutaVentana,
      'POST /autorizaciones': () => ({ status: 201, body: { autorizacion, docente } }),
    });
    renderizarConSesion('/autorizar/nueva', 'ACUDIENTE');
    await screen.findByRole('region', { name: 'Elige el día' });
    await userEvent.click(dia(17));
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    await userEvent.type(screen.getByLabelText('Nombres *'), 'Luz Dary');
    await userEvent.type(screen.getByLabelText('Apellidos *'), 'Ruiz');
    await userEvent.type(screen.getByLabelText('Número de documento *'), '1017244901');
    await userEvent.selectOptions(screen.getByLabelText('Parentesco con el estudiante *'), 'TIO');
    await userEvent.click(screen.getByRole('button', { name: 'Autorizar' }));

    expect(await screen.findByText(titulo)).toBeInTheDocument();
    // El correo en blanco no se envía.
    expect(cuerpo(llamadas.find((l) => l.clave === 'POST /autorizaciones')!.init)).not.toHaveProperty('correo');
  });

  it.each([
    ['restringida, junto al documento', 'numeroDocumento', 'Esta persona no puede recoger al menor. Comunícate con coordinación'],
    ['fuera de plazo, en una alerta', 'fecha', 'Faltan menos de 2 horas para la salida. Este caso se tramita como excepción ante coordinación'],
  ])('HU05-E5: persona o fecha %s', async (_caso, campo, message) => {
    fetchFalso({
      ...conPases(pase),
      ...rutaVentana,
      'POST /autorizaciones': () => ({ status: 400, body: { statusCode: 400, message, campo } }),
    });
    renderizarConSesion('/autorizar/nueva', 'ACUDIENTE');
    await screen.findByRole('region', { name: 'Elige el día' });
    await userEvent.click(dia(17));
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    await userEvent.type(screen.getByLabelText('Nombres *'), 'Carlos');
    await userEvent.type(screen.getByLabelText('Apellidos *'), 'Lopera');
    await userEvent.type(screen.getByLabelText('Número de documento *'), '98552117');
    await userEvent.selectOptions(screen.getByLabelText('Parentesco con el estudiante *'), 'OTRO');
    await userEvent.click(screen.getByRole('button', { name: 'Autorizar' }));

    expect(await screen.findByText(message)).toBeInTheDocument();
    if (campo === 'numeroDocumento') {
      expect(screen.getByLabelText('Número de documento *')).toBeInvalid();
    }
    expect(screen.queryByText('Autorización registrada')).not.toBeInTheDocument();
  });

  it('HU05-E4: el pase temporal dice de quién es, de qué día y que lleve su documento', async () => {
    fetchFalso({
      ...rutaRenovar,
      'GET /autorizaciones/a-1/pase': () => ({
        status: 200,
        body: { ...autorizacion, codigo: pase.codigo, vigencia: pase.vigencia },
      }),
    });
    renderizarConSesion('/autorizar/a-1', 'ACUDIENTE');

    expect(await screen.findByRole('img', { name: 'Código QR temporal de Luz Dary Ruiz Ospina' })).toBeInTheDocument();
    expect(screen.getByText('Temporal')).toBeInTheDocument();
    expect(screen.getByText(/Solo el jue 17 dic/)).toBeInTheDocument();
    expect(screen.getByText(/Debe presentar su documento de identidad físico/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '⇪ Compartir con Luz Dary' })).toBeEnabled();
  });

  it('HU05-E7: lista las autorizaciones y cancela una, tras confirmarlo', async () => {
    let lista = [autorizacion, { ...autorizacion, uuid: 'a-0', estado: 'USADA', usadaEn: '2026-12-11T17:06:00Z' }];
    const { llamadas } = fetchFalso({
      ...rutaRenovar,
      'GET /autorizaciones/mias': () => ({ status: 200, body: lista }),
      'DELETE /autorizaciones/a-1': () => {
        const cancelada = { ...autorizacion, estado: 'CANCELADA' as const };
        lista = [cancelada, lista[1]];
        return {
          status: 200,
          body: { autorizacion: cancelada, docente: { nombre: 'Ana María Restrepo', avisada: true } },
        };
      },
    });
    renderizarConSesion('/autorizar', 'ACUDIENTE');

    const anteriores = within(await screen.findByRole('region', { name: 'Anteriores' }));
    expect(anteriores.getByText(/recogió a Sofía a las 12:06/)).toBeInTheDocument();
    expect(anteriores.queryByRole('button')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Cancelar autorización' }));
    expect(llamadas.some((l) => l.clave.startsWith('DELETE'))).toBe(false);
    await userEvent.click(screen.getByRole('button', { name: 'Sí, cancelar' }));

    expect(await screen.findByText('Autorización cancelada')).toBeInTheDocument();
    expect(screen.getByText(/Ana María Restrepo fue notificada/)).toBeInTheDocument();
    await vi.waitFor(() => expect(screen.queryByRole('region', { name: 'Próximas' })).not.toBeInTheDocument());
  });

  it('una docente no llega a las autorizaciones', async () => {
    fetchFalso(rutaRenovar);
    renderizarConSesion('/autorizar/nueva', 'DOCENTE');
    expect(await screen.findByText('No tiene permisos para esta función')).toBeInTheDocument();
  });
});
