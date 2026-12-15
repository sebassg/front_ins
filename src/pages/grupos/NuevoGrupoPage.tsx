import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { ApiError } from '../../api/client';
import { gruposApi } from '../../api/grupos';
import { Alerta } from '../../components/Alerta';
import { Campo } from '../../components/Campo';
import { EditorHorario } from '../../components/EditorHorario';
import { useEncabezado } from '../../components/encabezado';
import { resumenErrores } from '../../formularios/errores';
import { crearGrupoSchema, horarioDe, semanaDe, type CrearGrupoForm } from '../../grupos/esquemas';
import { aplicarErroresDeGrupo } from '../../grupos/errores';
import { SelectorTitular } from '../../grupos/SelectorTitular';
import type { EstadoGrupoCreado } from './GruposPage';

/** La semana con la que arranca el formulario: lunes a viernes, sin hora (F6 paso 3). */
const SEMANA_INICIAL = semanaDe().map((d, i) => ({ ...d, clase: i < 5 }));

/**
 * «Nuevo grupo» (F6 pasos 3 a 6; HU36-E1) con sus rechazos: nombre ya en uso
 * (HU36-E2) y días sin hora o ningún día de clase (HU36-E3). La titular es
 * opcional y solo puede ser una cuenta docente activa (HU32-E1, E2).
 */
export function NuevoGrupoPage() {
  useEncabezado({ titulo: 'Nuevo grupo', volverA: '/grupos', sinNavegacion: true });
  const navegar = useNavigate();
  const queryClient = useQueryClient();
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    control,
    setValue,
    formState: { errors, isSubmitted },
  } = useForm<CrearGrupoForm>({
    resolver: zodResolver(crearGrupoSchema),
    defaultValues: { nombre: '', dias: SEMANA_INICIAL, docenteUuid: '' },
  });

  const creacion = useMutation({ mutationFn: gruposApi.crear });

  const enviar = handleSubmit(async (f) => {
    setErrorGeneral(null);
    try {
      const grupo = await creacion.mutateAsync({
        nombre: f.nombre.trim().replace(/\s+/g, ' '),
        horario: horarioDe(f.dias),
        ...(f.docenteUuid ? { docenteUuid: f.docenteUuid } : {}),
      });
      await queryClient.invalidateQueries({ queryKey: ['grupos'] });
      const estado: EstadoGrupoCreado = { creado: { id: grupo.id, nombre: grupo.nombre } };
      navegar('/grupos', { replace: true, state: estado });
    } catch (error) {
      setErrorGeneral(aplicarErroresDeGrupo(error, setError));
    }
  });

  const { total: pendientes } = resumenErrores(errors);
  const titularInvalida = creacion.error instanceof ApiError && errors.docenteUuid;

  return (
    <form className="formulario" onSubmit={enviar} noValidate>
      {isSubmitted && pendientes > 0 && (
        <Alerta nivel="advertencia" titulo={pendientes === 1 ? 'Revisa 1 dato' : `Revisa ${pendientes} datos`}>
          {pendientes === 1 ? 'Está resaltado abajo.' : 'Están resaltados abajo.'}
        </Alerta>
      )}
      {errorGeneral && <Alerta nivel="advertencia" titulo={errorGeneral} />}

      <Campo
        etiqueta="Nombre del grupo *"
        autoComplete="off"
        ayuda={errors.nombre ? undefined : 'Por ejemplo, Transición C.'}
        error={errors.nombre?.message}
        {...register('nombre')}
      />

      <EditorHorario register={register} control={control} setValue={setValue} errors={errors} />

      <SelectorTitular registro={register('docenteUuid')} error={errors.docenteUuid?.message} opcional />
      {titularInvalida && (
        <p className="t-pequeno t-suave">Puedes crear el grupo sin titular y asignarla cuando active su cuenta.</p>
      )}

      <Alerta nivel="info" titulo="Rige desde hoy">
        El pase y las autorizaciones de este grupo se calculan con la hora de cada día.
      </Alerta>

      <button type="submit" className="boton boton--primario" disabled={creacion.isPending}>
        {creacion.isPending ? 'Creando…' : 'Crear grupo'}
      </button>
    </form>
  );
}
