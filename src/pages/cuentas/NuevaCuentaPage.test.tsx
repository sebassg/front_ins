import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fichaCuenta, perfilCreado, UUID_CUENTA } from '../../test/datos-cuentas';
import { cuerpo, fetchFalso } from '../../test/fetch-falso';
import { renderizarConSesion, rutaRenovar } from '../../test/renderizar';

async function diligenciar({ usuario = 'LGaviria' } = {}) {
  await userEvent.type(await screen.findByLabelText('Número de documento *'), '43512778');
  await userEvent.type(screen.getByLabelText('Nombres *'), 'Liliana');
  await userEvent.type(screen.getByLabelText('Apellidos *'), 'Gaviria Ochoa');
  await userEvent.type(
    screen.getByLabelText('Correo institucional *'),
    'Liliana.Gaviria@IEstebanOchoa.edu.co',
  );
  await userEvent.type(screen.getByLabelText('Usuario institucional *'), usuario);
}

const crear = () => screen.getByRole('button', { name: 'Crear cuenta y enviar enlace' });

describe('nueva cuenta del personal (HU28, flujo F8)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('valida antes de enviar y resume lo que falta', async () => {
    const { llamadas } = fetchFalso({ ...rutaRenovar });
    renderizarConSesion('/cuentas/nueva');
    await screen.findByLabelText('Número de documento *');

    await userEvent.click(crear());

    expect(await screen.findByText('Faltan 5 datos por diligenciar')).toBeInTheDocument();
    expect(screen.getByText('Ingresa el usuario institucional.')).toBeInTheDocument();
    expect(llamadas.some((l) => l.clave === 'POST /usuarios')).toBe(false);
  });

  it('HU28-E2: rechaza un usuario institucional de solo dígitos', async () => {
    const { llamadas } = fetchFalso({ ...rutaRenovar });
    renderizarConSesion('/cuentas/nueva');

    await diligenciar({ usuario: '43512778' });
    await userEvent.click(crear());

    expect(await screen.findByLabelText('Usuario institucional *')).toHaveAccessibleDescription(
      'El usuario institucional debe contener al menos una letra.',
    );
    expect(llamadas.some((l) => l.clave === 'POST /usuarios')).toBe(false);
  });

  it('HU28-E1: crea la cuenta de una docente y muestra «Cuenta creada»', async () => {
    const { llamadas } = fetchFalso({
      ...rutaRenovar,
      'POST /usuarios': () => ({ status: 201, body: perfilCreado }),
      [`GET /usuarios/${UUID_CUENTA}`]: () => ({ status: 200, body: fichaCuenta }),
    });
    renderizarConSesion('/cuentas/nueva');

    await diligenciar();
    await userEvent.click(screen.getByLabelText('Administrativo'));
    await userEvent.click(screen.getByLabelText('Docente'));
    await userEvent.click(crear());

    expect(await screen.findByText('Cuenta creada')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Enviamos el enlace de activación a liliana.gaviria@iestebanochoa.edu.co. Vence en 72 horas.',
      ),
    ).toBeInTheDocument();
    const envio = llamadas.find((l) => l.clave === 'POST /usuarios')!;
    expect(cuerpo(envio.init)).toEqual({
      tipoDocumento: 'CC',
      numeroDocumento: '43512778',
      nombres: 'Liliana',
      apellidos: 'Gaviria Ochoa',
      correo: 'liliana.gaviria@iestebanochoa.edu.co',
      usuarioInstitucional: 'lgaviria',
      rol: 'DOCENTE',
    });
    // Recién creada no se ofrece reenviar; «Asignarle un grupo» espera a HU32.
    expect(
      screen.queryByRole('button', { name: 'Reenviar enlace de activación' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/Asignarle un grupo/)).not.toBeInTheDocument();
  });

  it('HU28-E3: marca el campo que ya pertenece a otra cuenta', async () => {
    fetchFalso({
      ...rutaRenovar,
      'POST /usuarios': () => ({
        status: 409,
        body: {
          statusCode: 409,
          message: 'Ya existe una cuenta con ese correo electrónico',
          campo: 'correo',
        },
      }),
    });
    renderizarConSesion('/cuentas/nueva');

    await diligenciar();
    await userEvent.click(crear());

    const correo = await screen.findByLabelText('Correo institucional *');
    expect(correo).toHaveAttribute('aria-invalid', 'true');
    expect(correo).toHaveAccessibleDescription('Ya existe una cuenta con ese correo electrónico');
    expect(screen.getByText('Revisa 1 dato')).toBeInTheDocument();
    expect(screen.getByText('Ya pertenece a otra cuenta.')).toBeInTheDocument();
    expect(screen.getByLabelText('Número de documento *')).not.toHaveAttribute('aria-invalid');
  });
});
