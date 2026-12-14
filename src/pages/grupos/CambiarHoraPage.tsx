import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Link } from 'react-router';
import { ApiError } from '../../api/client';
import { gruposApi } from '../../api/grupos';
import { MOTIVOS_CAMBIO, type CambioRegistrado, type GrupoDetalle } from '../../api/tipos';
import { useAuth } from '../../auth/auth-context';
import { Alerta } from '../../components/Alerta';
import { CalendarioMultiple } from '../../components/CalendarioMultiple';
import { Campo, CampoSelector } from '../../components/Campo';
import { Cargando } from '../../components/Cargando';
import { useEncabezado } from '../../components/encabezado';
import { aplicarErroresDelServidor } from '../../formularios/errores';
import { cambioHoraSchema, type CambioHoraForm } from '../../grupos/esquemas-cambio';
import { fechaDia, horaEfectiva, hoyISO, listaDeFechas } from '../../grupos/horario';
import { useGrupo } from './useGrupo';

/**
 * «Cambiar la hora de unos días» (F7 pasos 2 a 4; HU23-E1, E2): se eligen los
 * días en el calendario, luego la hora y el motivo, y se avisa. La docente
 * llega desde «Hora salida» y el personal administrativo desde el grupo
 * (HU23-E4); el horario semanal no se toca (RN-S54).
 */
export function CambiarHoraPage() {
  const { id, grupo } = useGrupo();
  const docente = useAuth().usuario?.rol === 'DOCENTE';
  const volverA = docente ? '/hora-salida' : `/grupos/${id}`;
  useEncabezado({ titulo: 'Cambiar la hora', volverA, sinNavegacion: true });

  if (grupo.isPending) return <Cargando />;
  if (!grupo.data) return <Alerta nivel="advertencia" titulo={grupo.error.message} />;
  return <Pasos grupo={grupo.data} volverA={volverA} />;
}

function Pasos({ grupo, volverA }: { grupo: GrupoDetalle; volverA: string }) {
  const hoy = hoyISO();
  const [fechas, setFechas] = useState<string[]>([]);
  const [paso, setPaso] = useState<'dias' | 'datos'>('dias');
  const [faltanDias, setFaltanDias] = useState(false);
  const [hecho, setHecho] = useState<CambioRegistrado | null>(null);

  if (hecho) return <Notificado grupo={grupo} cambio={hecho} volverA={volverA} />;

  if (paso === 'dias') {
    return (
      <>
        <p className="t-pequeno t-suave">
          {grupo.nombre} · horario semanal: {grupo.horarioResumido}
        </p>
        <CalendarioMultiple
          etiqueta="Elige uno o varios días"
          seleccion={fechas}
          onCambiar={(f) => {
            setFechas(f);
            setFaltanDias(false);
          }}
          desde={hoy}
          habilitado={(f) => horaEfectiva(grupo, f) !== null}
        />
        {faltanDias && <p className="campo__error">Elige al menos un día.</p>}
        <p className="t-pequeno t-suave">
          {fechas.length === 0
            ? 'Se puede elegir desde hoy. Los días sin clase no se pueden elegir.'
            : `${fechas.length === 1 ? '1 día' : `${fechas.length} días`} · ${listaDeFechas(fechas)}`}
        </p>
        <div className="espaciador" />
        <button
          type="button"
          className="boton boton--primario"
          onClick={() => (fechas.length ? setPaso('datos') : setFaltanDias(true))}
        >
          Continuar
        </button>
      </>
    );
  }

  return (
    <Datos
      grupo={grupo}
      fechas={fechas}
      hoy={hoy}
      onVolver={() => setPaso('dias')}
      onHecho={setHecho}
    />
  );
}

function Datos({
  grupo,
  fechas,
  hoy,
  onVolver,
  onHecho,
}: {
  grupo: GrupoDetalle;
  fechas: string[];
  hoy: string;
  onVolver: () => void;
  onHecho: (c: CambioRegistrado) => void;
}) {
  const queryClient = useQueryClient();
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors },
  } = useForm<CambioHoraForm>({
    resolver: zodResolver(cambioHoraSchema),
    defaultValues: { hora: '', motivo: '', detalle: '' },
  });
  const [hora, motivo] = useWatch({ control, name: ['hora', 'motivo'] });
  const registro = useMutation({ mutationFn: gruposApi.cambiarHora });

  const enviar = handleSubmit(async (f) => {
    setErrorGeneral(null);
    const iguales = fechas.filter((d) => horaEfectiva(grupo, d) === f.hora);
    if (iguales.length > 0) {
      setError('hora', {
        type: 'validate',
        message: `Esa ya es la hora de salida del grupo ese día (${listaDeFechas(iguales)}).`,
      });
      return;
    }
    try {
      const cambio = await registro.mutateAsync({
        id: grupo.id,
        fechas,
        hora: f.hora,
        motivo: f.motivo as keyof typeof MOTIVOS_CAMBIO,
        ...(f.detalle.trim() ? { detalle: f.detalle.trim() } : {}),
      });
      await queryClient.invalidateQueries({ queryKey: ['grupo', grupo.id] });
      onHecho(cambio);
    } catch (error) {
      // Un día pasado o sin clase se corrige eligiendo otros días.
      if (error instanceof ApiError && error.campo === 'fechas') {
        setErrorGeneral(error.message);
        return;
      }
      setErrorGeneral(aplicarErroresDelServidor(error, setError, ['hora', 'motivo', 'detalle']));
    }
  });

  return (
    <form className="formulario" onSubmit={enviar} noValidate>
      <p className="t-pequeno t-suave">
        {grupo.nombre} · {listaDeFechas(fechas)}{' '}
        <button type="button" className="boton-enlace" onClick={onVolver}>
          Cambiar los días
        </button>
      </p>
      {errorGeneral && <Alerta nivel="advertencia" titulo={errorGeneral} />}

      <Campo etiqueta="Nueva hora de salida *" type="time" error={errors.hora?.message} {...register('hora')} />
      <CampoSelector etiqueta="Motivo *" vacio="Elige un motivo" error={errors.motivo?.message} {...register('motivo')}>
        {Object.entries(MOTIVOS_CAMBIO).map(([valor, texto]) => (
          <option key={valor} value={valor}>
            {texto}
          </option>
        ))}
      </CampoSelector>
      {motivo === 'OTRO' && (
        <Campo
          etiqueta="Describe el motivo *"
          autoComplete="off"
          error={errors.detalle?.message}
          {...register('detalle')}
        />
      )}

      <section className="tarjeta" aria-label="Días que cambian">
        <ul className="cambio-dias">
          {fechas.map((f) => (
            <li key={f}>
              <span>{fechaDia(f)}</span>
              <span>
                <s>{horaEfectiva(grupo, f)}</s> → <b>{hora || '—'}</b>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {fechas.includes(hoy) ? (
        <Alerta nivel="advertencia" titulo="El aviso es para hoy">
          Las familias se enteran por correo ahora mismo. Si alguien no alcanza a leerlo, llámalo.
        </Alerta>
      ) : (
        <Alerta nivel="info" titulo="Solo esos días">
          Los demás días el grupo sale a su hora habitual. Los pases de esos días vencen a la hora nueva.
        </Alerta>
      )}

      <button type="submit" className="boton boton--primario" disabled={registro.isPending}>
        {registro.isPending ? 'Notificando…' : 'Notificar a los acudientes'}
      </button>
    </form>
  );
}

function Notificado({
  grupo,
  cambio,
  volverA,
}: {
  grupo: GrupoDetalle;
  cambio: CambioRegistrado;
  volverA: string;
}) {
  const hora = cambio.dias[0]?.hora;
  return (
    <>
      <Alerta nivel="exito" titulo="Cambio notificado">
        {listaDeFechas(cambio.dias.map((d) => d.fecha))}: {grupo.nombre} sale a las {hora}.{' '}
        {cambio.avisados === 1 ? 'Se avisó por correo a 1 persona.' : `Se avisó por correo a ${cambio.avisados} personas.`}
      </Alerta>
      <section className="tarjeta" aria-label="Días que cambian">
        <ul className="cambio-dias">
          {cambio.dias.map((d) => (
            <li key={d.fecha}>
              <span>{fechaDia(d.fecha)}</span>
              <span>
                <s>{d.horaAnterior}</s> → <b>{d.hora}</b>
              </span>
            </li>
          ))}
        </ul>
      </section>
      <p className="t-pequeno t-suave">El horario semanal no cambia: pasados esos días, vuelve solo a la hora habitual.</p>
      <div className="espaciador" />
      <Link className="boton boton--secundario" to={volverA} replace>
        Listo
      </Link>
    </>
  );
}
