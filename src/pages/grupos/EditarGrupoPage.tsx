import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { gruposApi } from '../../api/grupos';
import { Alerta } from '../../components/Alerta';
import { Campo } from '../../components/Campo';
import { Cargando } from '../../components/Cargando';
import { useEncabezado } from '../../components/encabezado';
import { renombrarSchema, type RenombrarForm } from '../../grupos/esquemas';
import { aplicarErroresDeGrupo } from '../../grupos/errores';
import type { EstadoGrupoEditado } from './GrupoPage';
import { useGrupo, useGuardarGrupo } from './useGrupo';

/** «Editar» (HU38-E1): corregir el nombre, que no puede repetir el de otro grupo (HU36-E2). */
export function EditarGrupoPage() {
  const { id, grupo } = useGrupo();
  useEncabezado({
    titulo: grupo.data ? `Editar ${grupo.data.nombre}` : 'Editar grupo',
    volverA: `/grupos/${id}`,
    sinNavegacion: true,
  });
  if (grupo.isPending) return <Cargando />;
  if (!grupo.data) return <Alerta nivel="advertencia" titulo={grupo.error.message} />;
  return <FormularioNombre id={id} actual={grupo.data.nombre} />;
}

function FormularioNombre({ id, actual }: { id: string; actual: string }) {
  const navegar = useNavigate();
  const guardar = useGuardarGrupo(id);
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<RenombrarForm>({ resolver: zodResolver(renombrarSchema), defaultValues: { nombre: actual } });
  const cambio = useMutation({ mutationFn: gruposApi.renombrar });

  const enviar = handleSubmit(async ({ nombre }) => {
    setErrorGeneral(null);
    const limpio = nombre.trim().replace(/\s+/g, ' ');
    if (limpio === actual) {
      navegar(`/grupos/${id}`);
      return;
    }
    try {
      await guardar(await cambio.mutateAsync({ id, nombre: limpio }));
      const estado: EstadoGrupoEditado = { aviso: `El grupo ahora se llama ${limpio}` };
      navegar(`/grupos/${id}`, { replace: true, state: estado });
    } catch (error) {
      setErrorGeneral(aplicarErroresDeGrupo(error, setError));
    }
  });

  return (
    <form className="formulario" onSubmit={enviar} noValidate>
      {errorGeneral && <Alerta nivel="advertencia" titulo={errorGeneral} />}
      <Campo etiqueta="Nombre del grupo *" autoComplete="off" error={errors.nombre?.message} {...register('nombre')} />
      <p className="t-pequeno t-suave">
        Los estudiantes, la titular y el horario no cambian. El cambio queda en el historial del grupo.
      </p>
      <button type="submit" className="boton boton--primario" disabled={cambio.isPending}>
        {cambio.isPending ? 'Guardando…' : 'Guardar cambios'}
      </button>
    </form>
  );
}
