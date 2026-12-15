import type { Adulto, Autorizacion, PaseDeHoy, SalidaDelGrupo, Veredicto } from '../api/tipos';

export const SOFIA = { uuid: 'e-1', nombres: 'Sofía', apellidos: 'Ramírez Gómez', grupo: 'Transición A' };
export const MARTA: Adulto = {
  nombres: 'Marta L.',
  apellidos: 'Gómez Peláez',
  tipoDocumento: 'CC',
  numeroDocumento: '1094887213',
  parentesco: 'MADRE',
};
export const LUZ: Adulto = {
  nombres: 'Luz Dary',
  apellidos: 'Ruiz Ospina',
  tipoDocumento: 'CC',
  numeroDocumento: '1017244901',
  parentesco: 'TIO',
};

export const pase: PaseDeHoy = {
  estado: 'VIGENTE',
  codigo: 'RS1.3f2b8a52-5a0e-4c1c-9f43-0f7c2f6b1a11.AAAAAAAAAAAAAAAAAAAAAA',
  jornada: '2026-12-14',
  vigencia: { horaSalida: '12:00', validoHasta: '13:00' },
  entrega: null,
  estudiante: SOFIA,
  portador: MARTA,
};

export const autorizacion: Autorizacion = {
  uuid: 'a-1',
  fecha: '2026-12-17',
  estado: 'VIGENTE',
  tercero: LUZ,
  estudiante: SOFIA,
  usadaEn: null,
};

export const veredicto: Veredicto = {
  resultado: 'AUTORIZADO',
  motivo: 'Puede retirar al estudiante',
  manual: false,
  tipo: 'TITULAR',
  adulto: MARTA,
  autorizo: null,
  estudiante: SOFIA,
  entregadoEn: null,
};

export const salida: SalidaDelGrupo = {
  grupo: { id: '1', nombre: 'Transición A' },
  jornada: '2026-12-14',
  vigencia: { horaSalida: '12:00', validoHasta: '13:00' },
  entregados: 1,
  total: 3,
  estudiantes: [
    {
      ...SOFIA,
      estado: 'ENTREGADO',
      entrega: { momento: '2026-12-14T17:04:00Z', adulto: 'Marta L. Gómez Peláez', tipo: 'TITULAR', manual: false },
      terceros: [],
      restriccion: false,
    },
    {
      uuid: 'e-2',
      nombres: 'Mateo',
      apellidos: 'Castaño',
      estado: 'PRESENTE',
      entrega: null,
      terceros: ['Luz Dary Ruiz Ospina'],
      restriccion: false,
    },
    {
      uuid: 'e-3',
      nombres: 'Antonia',
      apellidos: 'Lopera',
      estado: 'PRESENTE',
      entrega: null,
      terceros: [],
      restriccion: true,
    },
  ],
};
