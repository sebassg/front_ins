import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { gruposApi } from '../../api/grupos';
import type { GrupoDetalle } from '../../api/tipos';
import { Alerta } from '../../components/Alerta';
import { Cargando } from '../../components/Cargando';
import { EditorHorario } from '../../components/EditorHorario';
import { useEncabezado } from '../../components/encabezado';
import { horarioDe, horarioSchema, semanaDe, type HorarioForm } from '../../grupos/esquemas';
import { aplicarErroresDeGrupo } from '../../grupos/errores';
import { fechaCorta, resumirHorario } from '../../grupos/horario';
import type { EstadoGrupoEditado } from './GrupoPage';
import { useGrupo, useGuardarGrupo } from './useGrupo';

/**
 * «Cambiar el horario semanal» (HU38-E2): rige desde mañana, todas las
 * semanas (RN-S56). Para uno o pocos días está el cambio puntual (HU23).
 */
export function HorarioGrupoPage() {
  const { id, grupo } = useGrupo();
  useEncabezado({ titulo: 'Horario semanal', volverA: `/grupos/${id}`, sinNavegacion: true });
  if (grupo.isPending) return <Cargando />;
  if (!grupo.data) return <Alerta nivel="advertencia" titulo={grupo.error.message} />;
  return <FormularioHorario grupo={grupo.data} />;
}

function FormularioHorario({ grupo }: { grupo: GrupoDetalle }) {
  const navegar = useNavigate();
  const guardar = useGuardarGrupo(grupo.id);
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  // Si ya hay un horario programado para mañana, se parte de ese.
  const vigente = grupo.horarioProgramado?.horario ?? grupo.horario;
  const {
    register,
    handleSubmit,
    setError,
    control,
    setValue,
    formState: { errors },
  } = useForm<HorarioForm>({ resolver: zodResolver(horarioSchema), defaultValues: { dias: semanaDe(vigente) } });
  const cambio = useMutation({ mutationFn: gruposApi.cambiarHorario });

  const enviar = handleSubmit(async ({ dias }) => {
    setErrorGeneral(null);
    try {
      const nuevo = await cambio.mutateAsync({ id: grupo.id, horario: horarioDe(dias) });
      await guardar(nuevo);
      const desde = nuevo.horarioProgramado?.vigenteDesde;
      const estado: EstadoGrupoEditado = {
        aviso: `Horario actualizado: ${resumirHorario(horarioDe(dias))}${desde ? `, desde el ${fechaCorta(desde)}` : ''}`,
      };
      navegar(`/grupos/${grupo.id}`, { replace: true, state: estado });
    } catch (error) {
      setErrorGeneral(aplicarErroresDeGrupo(error, setError));
    }
  });

  return (
    <form className="formulario" onSubmit={enviar} noValidate>
      {errorGeneral && <Alerta nivel="advertencia" titulo={errorGeneral} />}
      <p className="t-pequeno t-suave">
        {grupo.nombre} · hoy: {grupo.horarioResumido}
      </p>
      <EditorHorario
        register={register}
        control={control}
        setValue={setValue}
        errors={errors}
        etiqueta="Horario semanal nuevo *"
      />
      <Alerta nivel="info" titulo="Rige desde mañana, todas las semanas">
        Para uno o pocos días usa «Cambiar la hora de unos días»: no toca este horario.
      </Alerta>
      <button type="submit" className="boton boton--primario" disabled={cambio.isPending}>
        {cambio.isPending ? 'Guardando…' : 'Guardar horario'}
      </button>
    </form>
  );
}
