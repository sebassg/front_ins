import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { ApiError } from '../../api/client';
import { pasesApi } from '../../api/pases';
import {
  PARENTESCOS,
  TIPOS_DOCUMENTO,
  type AutorizacionConAviso,
  type EstudianteDelPase,
  type VentanaAutorizacion,
} from '../../api/tipos';
import { Alerta } from '../../components/Alerta';
import { BadgeEstado } from '../../components/BadgeEstado';
import { CalendarioMultiple } from '../../components/CalendarioMultiple';
import { Campo, CampoSelector } from '../../components/Campo';
import { Cargando } from '../../components/Cargando';
import { useEncabezado } from '../../components/encabezado';
import { aplicarErroresDelServidor } from '../../formularios/errores';
import { nombreDe } from '../../grupos/etiquetas';
import { DOCUMENTOS_DE_ADULTO, terceroSchema, type Tercero, type TerceroForm } from '../../pases/esquemas';
import { diasEntre, fechaLarga } from '../../pases/formato';
import { usePasesDeHoy } from '../../pases/usePasesDeHoy';
import { SinEstudiantes } from './MiPasePage';

/**
 * «Autorizar a un tercero» (F3; HU05-E1, E2, E5): primero la fecha, que es la
 * que decide si el plazo se cumple, y después la persona.
 */
export function NuevaAutorizacionPage() {
  useEncabezado({ titulo: 'Autorizar a un tercero', volverA: '/autorizar', sinNavegacion: true });
  const pases = usePasesDeHoy();
  const [elegido, setElegido] = useState<string | null>(null);

  if (pases.isPending) return <Cargando />;
  if (!pases.data) return <Alerta nivel="advertencia" titulo={pases.error.message} />;
  const estudiantes = pases.data.map((p) => p.estudiante);
  const estudiante = estudiantes.find((e) => e.uuid === elegido) ?? estudiantes[0];
  if (!estudiante) return <SinEstudiantes />;
  return (
    <Pasos key={estudiante.uuid} estudiante={estudiante} estudiantes={estudiantes} onEstudiante={setElegido} />
  );
}

function Pasos({
  estudiante,
  estudiantes,
  onEstudiante,
}: {
  estudiante: EstudianteDelPase;
  estudiantes: EstudianteDelPase[];
  onEstudiante: (uuid: string) => void;
}) {
  const [fecha, setFecha] = useState<string | null>(null);
  const [paso, setPaso] = useState<'fecha' | 'datos'>('fecha');
  const [faltaFecha, setFaltaFecha] = useState(false);
  const [hecho, setHecho] = useState<AutorizacionConAviso | null>(null);
  const ventana = useQuery({
    queryKey: ['ventana', estudiante.uuid],
    queryFn: ({ signal }) => pasesApi.ventana(estudiante.uuid, signal),
    staleTime: 0,
  });

  if (hecho) return <Registrada resultado={hecho} />;
  if (ventana.isPending) return <Cargando />;
  if (!ventana.data) return <Alerta nivel="advertencia" titulo={ventana.error.message} />;
  const { dias, horasAntes, fechas } = ventana.data;

  if (paso === 'datos' && fecha) {
    return (
      <Datos
        estudiante={estudiante}
        fecha={fecha}
        ventana={ventana.data}
        onVolver={() => {
          setPaso('fecha');
          void ventana.refetch();
        }}
        onHecho={setHecho}
      />
    );
  }

  const disponibles = new Set(fechas.filter((f) => f.disponible).map((f) => f.fecha));
  const hoyTarde = fechas[0]?.motivo === 'FUERA_DE_PLAZO';
  return (
    <>
      {estudiantes.length > 1 ? (
        <CampoSelector etiqueta="Estudiante" value={estudiante.uuid} onChange={(e) => onEstudiante(e.target.value)}>
          {estudiantes.map((e) => (
            <option key={e.uuid} value={e.uuid}>
              {nombreDe(e)}
            </option>
          ))}
        </CampoSelector>
      ) : (
        <section className="tarjeta">
          <p className="tarjeta__titulo">{nombreDe(estudiante)}</p>
          <p className="t-pequeno t-suave">{estudiante.grupo ?? 'Sin grupo'}</p>
        </section>
      )}
      <h1 className="t-h3">¿Qué día irá el tercero a la portería?</h1>
      <CalendarioMultiple
        etiqueta="Elige el día"
        seleccion={fecha ? [fecha] : []}
        // Un solo día: la última pulsación reemplaza a la anterior.
        onCambiar={(f) => {
          setFecha(f.find((x) => x !== fecha) ?? null);
          setFaltaFecha(false);
        }}
        desde={fechas[0].fecha}
        habilitado={(f) => disponibles.has(f)}
      />
      {faltaFecha && (
        <p className="campo__error" role="alert">
          Elige el día.
        </p>
      )}
      <p className="t-pequeno t-suave">
        Puedes autorizar hasta con {dias} días de anticipación y a más tardar {horasAntes} horas antes de la salida. Los
        días sin clase no se pueden elegir.
      </p>
      {hoyTarde && (
        <Alerta nivel="advertencia" titulo="Para hoy ya no puedes autorizar desde la aplicación">
          Quedan menos de {horasAntes} horas para la salida. Si es urgente, comunícate con coordinación: este caso lo
          aprueban allí como excepción.
        </Alerta>
      )}
      <div className="espaciador" />
      <button
        type="button"
        className="boton boton--primario"
        onClick={() => (fecha ? setPaso('datos') : setFaltaFecha(true))}
      >
        Continuar
      </button>
    </>
  );
}

/** El plazo, a la vista mientras se decide (F3 paso 2). */
function Plazo({ fecha, ventana }: { fecha: string; ventana: VentanaAutorizacion }) {
  const faltan = diasEntre(ventana.fechas[0].fecha, fecha);
  const horaSalida = ventana.fechas.find((f) => f.fecha === fecha)?.horaSalida;
  return (
    <section className="tarjeta" aria-label="Plazo">
      <div className="plazo__titulo">
        <b>{faltan === 0 ? 'Es para hoy' : faltan === 1 ? 'Falta 1 día' : `Faltan ${faltan} días`}</b>
        <BadgeEstado estado="vigente" texto="A tiempo" />
      </div>
      <div className="plazo__pista" aria-hidden="true">
        <span style={{ left: `${((ventana.dias - faltan) / ventana.dias) * 78}%` }} />
      </div>
      <p className="plazo__marcas">
        <span>{ventana.dias} días antes</span>
        <span>{ventana.horasAntes} h antes</span>
        <span>Salida {horaSalida}</span>
      </p>
    </section>
  );
}

const CAMPOS = ['nombres', 'apellidos', 'tipoDocumento', 'numeroDocumento', 'parentesco', 'correo'] as const;

function Datos({
  estudiante,
  fecha,
  ventana,
  onVolver,
  onHecho,
}: {
  estudiante: EstudianteDelPase;
  fecha: string;
  ventana: VentanaAutorizacion;
  onVolver: () => void;
  onHecho: (r: AutorizacionConAviso) => void;
}) {
  const queryClient = useQueryClient();
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const registro = useMutation({ mutationFn: pasesApi.autorizar });
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<TerceroForm, unknown, Tercero>({
    resolver: zodResolver(terceroSchema),
    defaultValues: { nombres: '', apellidos: '', tipoDocumento: 'CC', numeroDocumento: '', correo: '' },
  });

  const enviar = handleSubmit(async (tercero) => {
    setErrorGeneral(null);
    try {
      const resultado = await registro.mutateAsync({ ...tercero, estudianteUuid: estudiante.uuid, fecha });
      void queryClient.invalidateQueries({ queryKey: ['autorizaciones'] });
      onHecho(resultado);
    } catch (error) {
      // El plazo pudo cerrarse mientras se llenaba: el motivo lo dice el servidor.
      setErrorGeneral(
        error instanceof ApiError && error.campo === 'fecha'
          ? error.message
          : aplicarErroresDelServidor(error, setError, CAMPOS),
      );
    }
  });

  return (
    <form className="formulario" onSubmit={enviar} noValidate>
      <p className="t-pequeno t-suave">
        {nombreDe(estudiante)} · {fechaLarga(fecha)}{' '}
        <button type="button" className="boton-enlace" onClick={onVolver}>
          Cambiar el día
        </button>
      </p>
      <Plazo fecha={fecha} ventana={ventana} />
      {errorGeneral && <Alerta nivel="advertencia" titulo={errorGeneral} />}
      <Campo etiqueta="Nombres *" autoComplete="off" error={errors.nombres?.message} {...register('nombres')} />
      <Campo etiqueta="Apellidos *" autoComplete="off" error={errors.apellidos?.message} {...register('apellidos')} />
      <CampoSelector
        etiqueta="Tipo de documento *"
        error={errors.tipoDocumento?.message}
        {...register('tipoDocumento')}
      >
        {DOCUMENTOS_DE_ADULTO.map((t) => (
          <option key={t} value={t}>
            {TIPOS_DOCUMENTO[t]}
          </option>
        ))}
      </CampoSelector>
      <Campo
        etiqueta="Número de documento *"
        autoComplete="off"
        ayuda="En la portería lo comparan con su documento físico."
        error={errors.numeroDocumento?.message}
        {...register('numeroDocumento')}
      />
      <CampoSelector
        etiqueta="Parentesco con el estudiante *"
        vacio="Selecciona…"
        error={errors.parentesco?.message}
        {...register('parentesco')}
      >
        {Object.entries(PARENTESCOS).map(([valor, texto]) => (
          <option key={valor} value={valor}>
            {texto}
          </option>
        ))}
      </CampoSelector>
      <Campo
        etiqueta="Correo (opcional)"
        type="email"
        autoComplete="off"
        ayuda="Solo para avisarle si cambia la hora de salida de ese día."
        error={errors.correo?.message}
        {...register('correo')}
      />
      <button type="submit" className="boton boton--primario" disabled={registro.isPending}>
        {registro.isPending ? 'Autorizando…' : 'Autorizar'}
      </button>
    </form>
  );
}

function Registrada({ resultado: { autorizacion: a, docente } }: { resultado: AutorizacionConAviso }) {
  return (
    <>
      <Alerta nivel="exito" titulo="Autorización registrada">
        {nombreDe(a.tercero)} podrá recoger a {a.estudiante.nombres} el {fechaLarga(a.fecha)}.
      </Alerta>
      {docente?.avisada ? (
        <Alerta nivel="info" titulo="La docente ya fue notificada">
          {docente.nombre} recibió el aviso por correo.
        </Alerta>
      ) : (
        <Alerta
          nivel="info"
          titulo={docente ? 'No se pudo avisar a la docente por correo' : 'El grupo aún no tiene docente titular'}
        >
          {docente
            ? 'La autorización vale igual: la docente la verá en la lista de su grupo ese día.'
            : 'La autorización vale igual: la portería la reconoce al validar el pase.'}
        </Alerta>
      )}
      <Link className="boton boton--primario" to={`/autorizar/${a.uuid}`}>
        ◫ Compartir el pase con {a.tercero.nombres}
      </Link>
      <p className="t-pequeno t-suave">Lo necesitará en la portería, junto con su documento de identidad físico.</p>
      <div className="espaciador" />
      <Link className="boton boton--secundario" to="/" replace>
        Volver al inicio
      </Link>
    </>
  );
}
