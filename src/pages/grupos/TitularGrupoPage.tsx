import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { gruposApi } from '../../api/grupos';
import type { GrupoDetalle } from '../../api/tipos';
import { Alerta } from '../../components/Alerta';
import { Cargando } from '../../components/Cargando';
import { useEncabezado } from '../../components/encabezado';
import { aplicarErroresDeGrupo } from '../../grupos/errores';
import { nombreDe } from '../../grupos/etiquetas';
import { SelectorTitular } from '../../grupos/SelectorTitular';
import { useDocentes } from '../../grupos/useDocentes';
import type { EstadoGrupoEditado } from './GrupoPage';
import { useGrupo, useGuardarGrupo } from './useGrupo';

/**
 * «Docente titular» (F6 paso 5; HU32-E1 a E3): asignar la titular o relevar a
 * la actual. El relevo queda en el historial y lo que la anterior registró
 * sigue a su nombre.
 */
export function TitularGrupoPage() {
  const { id, grupo } = useGrupo();
  useEncabezado({ titulo: 'Docente titular', volverA: `/grupos/${id}`, sinNavegacion: true });
  if (grupo.isPending) return <Cargando />;
  if (!grupo.data) return <Alerta nivel="advertencia" titulo={grupo.error.message} />;
  return <FormularioTitular grupo={grupo.data} />;
}

function FormularioTitular({ grupo }: { grupo: GrupoDetalle }) {
  const navegar = useNavigate();
  const guardar = useGuardarGrupo(grupo.id);
  const docentes = useDocentes();
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors },
  } = useForm<{ docenteUuid: string }>({ defaultValues: { docenteUuid: grupo.docente?.uuid ?? '' } });
  const cambio = useMutation({ mutationFn: gruposApi.asignarDocente });
  const elegidaUuid = useWatch({ control, name: 'docenteUuid' });

  const elegida = docentes.data?.find((d) => d.uuid === elegidaUuid);
  const sinCambio = !elegida || elegida.uuid === grupo.docente?.uuid;

  const enviar = handleSubmit(async ({ docenteUuid }) => {
    setErrorGeneral(null);
    if (!elegida) {
      setError('docenteUuid', { type: 'required', message: 'Elige la docente titular.' });
      return;
    }
    try {
      await guardar(await cambio.mutateAsync({ id: grupo.id, docenteUuid }));
      const estado: EstadoGrupoEditado = {
        aviso: `${nombreDe(elegida)} es la docente titular de ${grupo.nombre}`,
      };
      navegar(`/grupos/${grupo.id}`, { replace: true, state: estado });
    } catch (error) {
      setErrorGeneral(aplicarErroresDeGrupo(error, setError));
    }
  });

  return (
    <form className="formulario" onSubmit={enviar} noValidate>
      {errorGeneral && <Alerta nivel="advertencia" titulo={errorGeneral} />}
      {grupo.docente && (
        <p className="t-pequeno t-suave">
          Hoy la titular de {grupo.nombre} es {nombreDe(grupo.docente)}. Si eliges a otra, la releva: el
          cambio queda en el historial y lo que ella registró sigue a su nombre.
        </p>
      )}
      <SelectorTitular
        registro={register('docenteUuid')}
        error={errors.docenteUuid?.message}
        grupoActual={grupo.id}
      />
      <button type="submit" className="boton boton--primario" disabled={cambio.isPending || sinCambio}>
        {cambio.isPending
          ? 'Asignando…'
          : elegida && !sinCambio
            ? `Asignar a ${nombreDe(elegida)}`
            : 'Asignar docente titular'}
      </button>
    </form>
  );
}
