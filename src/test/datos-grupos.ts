import type { GrupoDetalle, GrupoResumen, PaginaCuentas } from '../api/tipos';
import { cuentas } from './datos-cuentas';

/** Ana María Restrepo, docente activa; Liliana Gaviria, pendiente de activación (datos-cuentas). */
export const ANA = cuentas[0];
export const LILIANA = cuentas[1];

export const CARLOS = {
  uuid: '77777777-7777-4777-8777-777777777777',
  tipoDocumento: 'CC' as const,
  numeroDocumento: '71222333',
  nombres: 'Carlos',
  apellidos: 'Ríos',
  usuarioInstitucional: 'crios',
  rol: 'DOCENTE' as const,
  estado: 'ACTIVO' as const,
  ultimoIngreso: null,
};

/** GET usuarios?rol=DOCENTE. */
export const paginaDocentes: PaginaCuentas = { total: 3, usuarios: [ANA, LILIANA, CARLOS] };

const L_V_12 = [1, 2, 3, 4, 5].map((dia) => ({ dia, hora: '12:00' }));
const L_J_12_V_11 = [...L_V_12.slice(0, 4), { dia: 5, hora: '11:00' }];

export const grupos: GrupoResumen[] = [
  {
    id: '1',
    nombre: 'Transición A',
    jornada: 'MANANA',
    horaSalida: '12:00',
    horario: L_J_12_V_11,
    horarioResumido: 'L–J 12:00 · V 11:00',
    docente: { uuid: ANA.uuid, nombres: 'Ana María', apellidos: 'Restrepo' },
    estudiantes: 23,
  },
  {
    id: '2',
    nombre: 'Transición B',
    jornada: 'MANANA',
    horaSalida: '12:00',
    horario: L_V_12,
    horarioResumido: 'L–V 12:00',
    docente: null,
    estudiantes: 21,
  },
];

export const detalleA: GrupoDetalle = {
  ...grupos[0],
  horarioProgramado: null,
  proximosCambios: [],
  listaEstudiantes: [{ uuid: 'e-1', nombres: 'Pepito', apellidos: 'Pérez' }],
  historial: [
    {
      accion: 'GRUPO_DOCENTE_ASIGNADA',
      fecha: '2026-12-10T15:05:00.000Z',
      autor: 'Patricia Soto',
      detalle: { anterior: CARLOS.uuid, nueva: ANA.uuid },
    },
    {
      accion: 'GRUPO_CREADO',
      fecha: '2026-12-01T13:00:00.000Z',
      autor: 'Patricia Soto',
      detalle: { nombre: 'Transición A', horario: 'L–J 12:00 · V 11:00' },
    },
  ],
};

export const detalleB: GrupoDetalle = {
  ...grupos[1],
  horarioProgramado: null,
  proximosCambios: [],
  listaEstudiantes: [],
  historial: [],
};

export const L_J_12_V_11_HORARIO = L_J_12_V_11;
