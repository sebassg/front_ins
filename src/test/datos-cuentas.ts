import type { CuentaDePersonal, FichaDeCuenta, PerfilUsuario } from '../api/tipos';

export const UUID_CUENTA = '44444444-4444-4444-8444-444444444444';

export const cuentas: CuentaDePersonal[] = [
  {
    uuid: '55555555-5555-4555-8555-555555555555',
    tipoDocumento: 'CC',
    numeroDocumento: '43100200',
    nombres: 'Ana María',
    apellidos: 'Restrepo',
    usuarioInstitucional: 'arestrepo',
    rol: 'DOCENTE',
    estado: 'ACTIVO',
    ultimoIngreso: '2026-12-14T11:52:00.000Z',
  },
  {
    uuid: UUID_CUENTA,
    tipoDocumento: 'CC',
    numeroDocumento: '43512778',
    nombres: 'Liliana',
    apellidos: 'Gaviria Ochoa',
    usuarioInstitucional: 'lgaviria',
    rol: 'DOCENTE',
    estado: 'PENDIENTE_ACTIVACION',
    ultimoIngreso: null,
  },
  {
    uuid: '66666666-6666-4666-8666-666666666666',
    tipoDocumento: 'CC',
    numeroDocumento: '1000000001',
    nombres: 'Patricia',
    apellidos: 'Soto',
    usuarioInstitucional: 'psoto',
    rol: 'ADMINISTRATIVO',
    estado: 'ACTIVO',
    ultimoIngreso: '2026-12-13T12:30:00.000Z',
  },
];

export const fichaCuenta: FichaDeCuenta = {
  ...cuentas[1],
  correo: 'liliana.gaviria@iestebanochoa.edu.co',
  telefono: '3104552018',
  creadoPor: 'Patricia Soto',
  creadoEn: '2026-12-01T15:00:00.000Z',
  activada: false,
};

export const perfilCreado: PerfilUsuario = {
  uuid: UUID_CUENTA,
  tipoDocumento: 'CC',
  numeroDocumento: '43512778',
  nombres: 'Liliana',
  apellidos: 'Gaviria Ochoa',
  correo: 'liliana.gaviria@iestebanochoa.edu.co',
  usuarioInstitucional: 'lgaviria',
  rol: 'DOCENTE',
  estado: 'PENDIENTE_ACTIVACION',
};
