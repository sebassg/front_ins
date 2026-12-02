import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm, type Path } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { usuariosApi } from '../../api/usuarios';
import { ROLES_DE_PERSONAL, TIPOS_DOCUMENTO, type CrearCuentaBody } from '../../api/tipos';
import { Alerta } from '../../components/Alerta';
import { Campo, CampoSelector } from '../../components/Campo';
import { useEncabezado } from '../../components/encabezado';
import { crearCuentaSchema, type CrearCuentaForm } from '../../cuentas/esquemas';
import { aplicarErroresDelServidor, resumenErrores } from '../../formularios/errores';

/** Lo que la ficha muestra al llegar desde la creación («Cuenta creada», F8-3). */
export interface EstadoCuentaCreada {
  creada: true;
  correo: string;
}

const CAMPOS: Path<CrearCuentaForm>[] = [
  'tipoDocumento',
  'numeroDocumento',
  'nombres',
  'apellidos',
  'correo',
  'usuarioInstitucional',
  'telefono',
  'rol',
];

const VACIO: CrearCuentaForm = {
  tipoDocumento: 'CC',
  numeroDocumento: '',
  nombres: '',
  apellidos: '',
  correo: '',
  usuarioInstitucional: '',
  telefono: '',
  rol: 'DOCENTE',
};

function cuerpoDeCuenta(f: CrearCuentaForm): CrearCuentaBody {
  return {
    tipoDocumento: f.tipoDocumento,
    numeroDocumento: f.numeroDocumento.trim(),
    nombres: f.nombres.trim(),
    apellidos: f.apellidos.trim(),
    correo: f.correo.trim().toLowerCase(),
    usuarioInstitucional: f.usuarioInstitucional.trim().toLowerCase(),
    telefono: f.telefono.trim() || undefined,
    rol: f.rol,
  };
}

/**
 * «Nueva cuenta» (flujo F8, paso 2; HU28-E1) con sus rechazos: usuario de
 * solo dígitos (HU28-E2) y documento, correo o usuario ya en uso (HU28-E3).
 */
export function NuevaCuentaPage() {
  useEncabezado({ titulo: 'Nueva cuenta', volverA: '/cuentas', sinNavegacion: true });
  const navegar = useNavigate();
  const queryClient = useQueryClient();
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitted },
  } = useForm<CrearCuentaForm>({
    resolver: zodResolver(crearCuentaSchema),
    defaultValues: VACIO,
  });

  const creacion = useMutation({ mutationFn: usuariosApi.crear });

  const enviar = handleSubmit(async (formulario) => {
    setErrorGeneral(null);
    const cuerpo = cuerpoDeCuenta(formulario);
    try {
      const perfil = await creacion.mutateAsync(cuerpo);
      await queryClient.invalidateQueries({ queryKey: ['cuentas'] });
      const estado: EstadoCuentaCreada = { creada: true, correo: cuerpo.correo };
      navegar(`/cuentas/${perfil.uuid}`, { replace: true, state: estado });
    } catch (error) {
      setErrorGeneral(aplicarErroresDelServidor(error, setError, CAMPOS));
    }
  });

  const { total: pendientes, delServidor } = resumenErrores(errors);
  const enviando = creacion.isPending;

  return (
    <form className="formulario" onSubmit={enviar} noValidate>
      {isSubmitted && pendientes > 0 && (
        <Alerta
          nivel="advertencia"
          titulo={
            delServidor > 0
              ? `Revisa ${pendientes === 1 ? '1 dato' : `${pendientes} datos`}`
              : pendientes === 1
                ? 'Falta 1 dato por diligenciar'
                : `Faltan ${pendientes} datos por diligenciar`
          }
        >
          {delServidor > 0
            ? delServidor === 1
              ? 'Ya pertenece a otra cuenta.'
              : 'Ya pertenecen a otra cuenta.'
            : pendientes === 1
              ? 'Está resaltado abajo.'
              : 'Están resaltados abajo.'}
        </Alerta>
      )}
      {errorGeneral && <Alerta nivel="advertencia" titulo={errorGeneral} />}

      <div className="par-campos">
        <CampoSelector etiqueta="Tipo *" error={errors.tipoDocumento?.message} {...register('tipoDocumento')}>
          {Object.keys(TIPOS_DOCUMENTO).map((tipo) => (
            <option key={tipo} value={tipo}>
              {tipo}
            </option>
          ))}
        </CampoSelector>
        <Campo
          etiqueta="Número de documento *"
          autoComplete="off"
          error={errors.numeroDocumento?.message}
          {...register('numeroDocumento')}
        />
      </div>
      <div className="par-campos">
        <Campo etiqueta="Nombres *" autoComplete="off" error={errors.nombres?.message} {...register('nombres')} />
        <Campo
          etiqueta="Apellidos *"
          autoComplete="off"
          error={errors.apellidos?.message}
          {...register('apellidos')}
        />
      </div>
      <Campo
        etiqueta="Correo institucional *"
        type="email"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        ayuda={errors.correo ? undefined : 'Allí recibirá el enlace para activar su cuenta.'}
        error={errors.correo?.message}
        {...register('correo')}
      />
      <Campo
        etiqueta="Usuario institucional *"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        ayuda={errors.usuarioInstitucional ? undefined : 'Con él ingresa al sistema. Debe tener al menos una letra.'}
        error={errors.usuarioInstitucional?.message}
        {...register('usuarioInstitucional')}
      />
      <Campo
        etiqueta="Teléfono (opcional)"
        type="tel"
        inputMode="tel"
        autoComplete="off"
        error={errors.telefono?.message}
        {...register('telefono')}
      />

      <fieldset className="seccion-formulario">
        <legend className="eyebrow">Rol *</legend>
        <div className="opciones-tarjeta">
          {Object.entries(ROLES_DE_PERSONAL).map(([valor, texto]) => (
            <label key={valor} className="opcion-tarjeta">
              <input type="radio" value={valor} {...register('rol')} />
              <span>{texto}</span>
            </label>
          ))}
        </div>
        {errors.rol && <p className="campo__error">{errors.rol.message}</p>}
        <p className="t-pequeno t-suave">
          Los acudientes no se crean aquí: se registran con el estudiante.
        </p>
      </fieldset>

      <button
        type="submit"
        className={`boton boton--primario${pendientes > 0 ? ' boton--deshabilitado' : ''}`}
        aria-disabled={pendientes > 0 || undefined}
        disabled={enviando}
      >
        {enviando ? 'Creando…' : 'Crear cuenta y enviar enlace'}
      </button>
    </form>
  );
}
