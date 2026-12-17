/** Espejo de los contratos del backend (back_ins/src/modules). */

export const ROLES = ['ACUDIENTE', 'DOCENTE', 'ADMINISTRATIVO'] as const;
export type Rol = (typeof ROLES)[number];

export type EstadoUsuario = 'PENDIENTE_ACTIVACION' | 'ACTIVO' | 'INACTIVO';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

/** Respuesta de POST auth/iniciar-sesion. */
export interface SesionIniciada extends TokenPair {
  usuario: { uuid: string; nombres: string; apellidos: string; rol: Rol };
}

/** Respuesta de GET usuarios/yo. */
export interface PerfilUsuario {
  uuid: string;
  tipoDocumento: string;
  numeroDocumento: string;
  nombres: string;
  apellidos: string;
  correo: string | null;
  /** HU28: identificador de ingreso del personal; `null` para los acudientes. */
  usuarioInstitucional?: string | null;
  rol: Rol;
  estado: EstadoUsuario;
}

export const NOMBRE_ROL: Record<Rol, string> = {
  ACUDIENTE: 'Acudiente',
  DOCENTE: 'Docente',
  ADMINISTRATIVO: 'Administrativo',
};

// --- Estudiantes y acudientes titulares (EP01) -------------------------------

export const TIPOS_DOCUMENTO = {
  RC: 'Registro civil',
  TI: 'Tarjeta de identidad',
  CC: 'Cédula de ciudadanía',
  CE: 'Cédula de extranjería',
  PA: 'Pasaporte',
  PEP: 'Permiso especial de permanencia',
} as const;
export type TipoDocumento = keyof typeof TIPOS_DOCUMENTO;

export const PARENTESCOS = {
  MADRE: 'Madre',
  PADRE: 'Padre',
  ABUELO: 'Abuelo(a)',
  TIO: 'Tío(a)',
  HERMANO: 'Hermano(a)',
  TUTOR_LEGAL: 'Tutor legal',
  OTRO: 'Otro',
} as const;
export type Parentesco = keyof typeof PARENTESCOS;

export type EstadoEstudiante = 'ACTIVO' | 'RETIRADO';
export type EstadoVinculo = 'ACTIVO' | 'INACTIVO';

/** GET grupos. `id` llega como texto (BIGINT). */
export interface Grupo {
  id: string;
  nombre: string;
  jornada: 'MANANA' | 'TARDE' | 'UNICA';
  horaSalida: string;
}

/** Un resultado de GET estudiantes. */
export interface ResumenEstudiante {
  uuid: string;
  numeroDocumento: string;
  nombres: string;
  apellidos: string;
  estado: EstadoEstudiante;
  grupo: string | null;
  acudienteTitular: string | null;
}

export interface PaginaEstudiantes {
  total: number;
  estudiantes: ResumenEstudiante[];
}

export interface AcudienteFicha {
  uuid: string;
  tipoDocumento: TipoDocumento;
  numeroDocumento: string;
  nombres: string;
  apellidos: string;
  correo: string | null;
  telefono: string | null;
  parentesco: Parentesco;
  titular: boolean;
  /** Estado del vínculo con este estudiante. */
  estado: EstadoVinculo;
  /** Estado de la cuenta del acudiente. */
  estadoCuenta: EstadoUsuario;
}

/** GET estudiantes/:uuid y respuesta de los PATCH. */
export interface FichaEstudiante {
  uuid: string;
  tipoDocumento: TipoDocumento;
  numeroDocumento: string;
  nombres: string;
  apellidos: string;
  fechaNacimiento: string | null;
  estado: EstadoEstudiante;
  grupo: Grupo | null;
  acudientes: AcudienteFicha[];
  autorizacionDatos: {
    otorgadoEn: string;
    otorgadoPor: string;
    versionAviso: string;
    revocadoEn: string | null;
  } | null;
  creadoEn: string;
  actualizadoEn: string;
  actualizadoPor: string | null;
}

export interface RegistrarEstudianteBody {
  tipoDocumento: TipoDocumento;
  numeroDocumento: string;
  nombres: string;
  apellidos: string;
  fechaNacimiento?: string;
  grupoId: number;
  acudiente: {
    tipoDocumento: TipoDocumento;
    numeroDocumento: string;
    nombres: string;
    apellidos: string;
    correo: string;
    telefono?: string;
    parentesco: Parentesco;
  };
  autorizacionTratamientoDatos: true;
}

/** Respuesta 201 de POST estudiantes. */
export interface EstudianteRegistrado {
  ficha: FichaEstudiante;
  cuentaAcudiente: 'CREADA' | 'REUTILIZADA';
}

export interface ActualizarEstudianteBody {
  nombres?: string;
  apellidos?: string;
  fechaNacimiento?: string;
  grupoId?: number;
  estado?: EstadoEstudiante;
}

export interface ActualizarAcudienteBody {
  correo?: string;
  /** `null` borra el teléfono. */
  telefono?: string | null;
  parentesco?: Parentesco;
  estado?: EstadoVinculo;
}

// --- Cuentas del personal (HU28, HU29) ---------------------------------------

/** Los roles que se crean desde Cuentas: los acudientes los crea HU01. */
export const ROLES_DE_PERSONAL = {
  DOCENTE: 'Docente',
  ADMINISTRATIVO: 'Administrativo',
} as const;
export type RolDePersonal = keyof typeof ROLES_DE_PERSONAL;

/** Cuerpo de POST usuarios (HU28-E1). */
export interface CrearCuentaBody {
  tipoDocumento: TipoDocumento;
  numeroDocumento: string;
  nombres: string;
  apellidos: string;
  correo: string;
  usuarioInstitucional: string;
  telefono?: string;
  rol: RolDePersonal;
}

/** Un resultado de GET usuarios (HU29-E1). */
export interface CuentaDePersonal {
  uuid: string;
  tipoDocumento: TipoDocumento;
  numeroDocumento: string;
  nombres: string;
  apellidos: string;
  usuarioInstitucional: string | null;
  rol: Rol;
  estado: EstadoUsuario;
  /** Último inicio de sesión, en ISO 8601; `null` si nunca ha entrado. */
  ultimoIngreso: string | null;
}

/** Filtros de GET usuarios (HU29-E1); vacío es «todos». */
export interface FiltrosCuentas {
  rol: Extract<Rol, 'DOCENTE' | 'ADMINISTRATIVO'> | '';
  estado: EstadoUsuario | '';
}

export interface PaginaCuentas {
  total: number;
  usuarios: CuentaDePersonal[];
}

/** GET usuarios/:uuid (HU29-E2). */
export interface FichaDeCuenta extends CuentaDePersonal {
  correo: string | null;
  telefono: string | null;
  creadoPor: string | null;
  creadoEn: string;
  /** Si ya definió su contraseña con el enlace de activación (HU33-E1). */
  activada: boolean;
}

// --- Grupos (HU36, HU37, HU38 y HU32) ---------------------------------------

/** Un día de clase: ISO 8601 (1 es lunes, 6 es sábado) y su hora de salida `HH:MM`. */
export interface DiaDeClase {
  dia: number;
  hora: string;
}

/** La docente titular de un grupo (HU32-E1). */
export interface Titular {
  uuid: string;
  nombres: string;
  apellidos: string;
}

/** GET grupos (HU37-E1): un grupo del listado. La docente recibe solo los suyos (HU37-E4). */
export interface GrupoResumen extends Grupo {
  /** El horario que rige hoy, de lunes a sábado. */
  horario: DiaDeClase[];
  /** «L–J 12:00 · V 11:00». */
  horarioResumido: string;
  docente: Titular | null;
  /** Estudiantes activos. */
  estudiantes: number;
}

/** Una entrada del historial del grupo (HU38-E3), leída de la bitácora. */
export interface CambioDelGrupo {
  accion: string;
  fecha: string;
  autor: string | null;
  detalle: Record<string, unknown> | null;
}

/** HU23: el cambio puntual de la hora de salida de una fecha; prevalece sobre el horario semanal. */
export interface CambioPuntual {
  cambio: string;
  fecha: string;
  hora: string;
  horaAnterior: string;
  motivo: MotivoCambio;
  detalle: string | null;
  autor: string | null;
}

/** GET grupos/:id (HU37-E2). */
export interface GrupoDetalle extends GrupoResumen {
  /** El horario semanal que rige desde mañana, si se cambió hoy (HU38-E2). */
  horarioProgramado: { vigenteDesde: string; horario: DiaDeClase[] } | null;
  /** HU23: los cambios puntuales de hoy en adelante. */
  proximosCambios: CambioPuntual[];
  listaEstudiantes: { uuid: string; nombres: string; apellidos: string }[];
  historial: CambioDelGrupo[];
}

/** POST grupos (HU36-E1). */
export interface CrearGrupoBody {
  nombre: string;
  horario: DiaDeClase[];
  docenteUuid?: string;
}

/** Los motivos de un cambio de hora (catálogo de EP05). */
export const MOTIVOS_CAMBIO = {
  FESTIVIDAD: 'Festividad',
  REUNION_DOCENTES: 'Reunión de docentes',
  TERMINO_ANTICIPADO: 'Término anticipado de clases',
  JORNADA_PEDAGOGICA: 'Jornada pedagógica',
  OTRO: 'Otro',
} as const;
export type MotivoCambio = keyof typeof MOTIVOS_CAMBIO;

/** POST grupos/:id/cambios-hora (HU23-E1). */
export interface RegistrarCambioHoraBody {
  fechas: string[];
  hora: string;
  motivo: MotivoCambio;
  detalle?: string;
}

/** Lo que responde el registro del cambio: los días y a cuántos se avisó. */
export interface CambioRegistrado {
  cambio: string;
  dias: { fecha: string; horaAnterior: string; hora: string }[];
  avisados: number;
}

// --- Pase, autorización a un tercero y entrega (HU04, HU05, HU06) -------------

export type TipoPase = 'TITULAR' | 'TERCERO' | 'EXCEPCION';

/** Un adulto que puede retirar al estudiante. */
export interface Adulto {
  nombres: string;
  apellidos: string;
  tipoDocumento: TipoDocumento;
  numeroDocumento: string;
  parentesco: Parentesco;
}

export interface EstudianteDelPase {
  uuid: string;
  nombres: string;
  apellidos: string;
  grupo: string | null;
}

/** Hasta cuándo sirve un pase ese día: la hora de salida más el margen de la fila. */
export interface Vigencia {
  horaSalida: string;
  validoHasta: string;
}

/** GET pases/mios (HU04): el pase de hoy de un estudiante a cargo. */
export interface PaseDeHoy {
  estado: 'VIGENTE' | 'USADO' | 'VENCIDO' | 'BLOQUEADO' | 'SIN_CLASE';
  /** Lo que lleva el QR; solo si está vigente. */
  codigo: string | null;
  jornada: string;
  vigencia: Vigencia | null;
  entrega: { momento: string; adulto: string } | null;
  estudiante: EstudianteDelPase;
  portador: Adulto;
}

/** GET autorizaciones/ventana (HU05-E2): los días, decididos por el servidor. */
export interface VentanaAutorizacion {
  dias: number;
  horasAntes: number;
  fechas: {
    fecha: string;
    horaSalida: string | null;
    disponible: boolean;
    motivo: 'SIN_CLASE' | 'FUERA_DE_PLAZO' | null;
  }[];
}

/** POST autorizaciones (HU05-E1). */
export interface RegistrarAutorizacionBody {
  estudianteUuid: string;
  fecha: string;
  nombres: string;
  apellidos: string;
  tipoDocumento: TipoDocumento;
  numeroDocumento: string;
  parentesco: Parentesco;
  /** HU23-E3: solo para avisarle un cambio de hora de ese día. */
  correo?: string;
}

/** Una autorización, como la ve el titular que la otorgó (HU05-E7). */
export interface Autorizacion {
  uuid: string;
  fecha: string;
  estado: 'VIGENTE' | 'USADA' | 'CANCELADA' | 'VENCIDA';
  tercero: Adulto;
  estudiante: EstudianteDelPase;
  usadaEn: string | null;
}

/** GET autorizaciones/:uuid/pase (HU05-E4). */
export interface PaseDeTercero extends Autorizacion {
  codigo: string | null;
  vigencia: Vigencia | null;
}

/** Registrar o cancelar responde también a quién se le avisó. */
export interface AutorizacionConAviso {
  autorizacion: Autorizacion;
  docente: { nombre: string; avisada: boolean } | null;
}

export type ResultadoValidacion = 'AUTORIZADO' | 'PASE_USADO' | 'NO_AUTORIZADO' | 'VENCIDO' | 'RESTRICCION';

/** POST entregas/validar (HU06-E2 a E6, E8): uno por estudiante. */
export interface Veredicto {
  resultado: ResultadoValidacion;
  motivo: string;
  manual: boolean;
  tipo: TipoPase | null;
  adulto: Adulto | null;
  /** El titular que autorizó al tercero. */
  autorizo: string | null;
  estudiante: EstudianteDelPase | null;
  entregadoEn: string | null;
}

/** Lo que se presenta en la portería: el código escaneado o el documento digitado. */
export type Presentado = { codigo: string } | { documento: string };

export type EntregarBody = Presentado & { estudianteUuid?: string; documentoCotejado?: boolean };

/** Respuesta 201 de POST entregas. */
export interface EntregaRegistrada {
  uuid: string;
  momento: string;
  estudiante: EstudianteDelPase;
  adulto: string;
  tipo: TipoPase;
  manual: boolean;
}

/** GET entregas/grupo/:id (HU06-E1). */
export interface SalidaDelGrupo {
  grupo: { id: string; nombre: string };
  jornada: string;
  vigencia: Vigencia | null;
  entregados: number;
  total: number;
  estudiantes: {
    uuid: string;
    nombres: string;
    apellidos: string;
    estado: 'PRESENTE' | 'ENTREGADO';
    entrega: { momento: string; adulto: string; tipo: TipoPase; manual: boolean } | null;
    terceros: string[];
    restriccion: boolean;
  }[];
}
