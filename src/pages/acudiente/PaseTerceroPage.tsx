import { useMutation, useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router';
import { pasesApi } from '../../api/pases';
import { Alerta } from '../../components/Alerta';
import { BadgeEstado } from '../../components/BadgeEstado';
import { Cargando } from '../../components/Cargando';
import { CodigoQR } from '../../components/CodigoQR';
import { PaseSinCodigo, TarjetaPase } from '../../components/TarjetaPase';
import { useEncabezado } from '../../components/encabezado';
import { nombreDe } from '../../grupos/etiquetas';
import { fechaDia } from '../../grupos/horario';
import { compartirPase } from '../../pases/compartir';
import { documentoDe, fechaLarga, parentescoDe } from '../../pases/formato';

const MOTIVO = {
  VIGENTE: 'Comunícate con coordinación.',
  USADA: 'Este pase ya se usó.',
  CANCELADA: 'Cancelaste esta autorización.',
  VENCIDA: 'La fecha de esta autorización ya pasó.',
} as const;

/** «Pase del tercero» (F3 paso 4; HU05-E4): para mostrarlo o compartirlo. */
export function PaseTerceroPage() {
  useEncabezado({ titulo: 'Pase del tercero', volverA: '/autorizar' });
  const { uuid = '' } = useParams();
  const pase = useQuery({
    queryKey: ['pase-tercero', uuid],
    queryFn: ({ signal }) => pasesApi.paseDeTercero(uuid, signal),
  });
  const compartir = useMutation({
    mutationFn: ({ codigo, tercero, fecha }: { codigo: string; tercero: string; fecha: string }) =>
      compartirPase(codigo, tercero, fecha),
  });

  if (pase.isPending) return <Cargando />;
  if (!pase.data) return <Alerta nivel="advertencia" titulo={pase.error.message} />;
  const { codigo, tercero, estudiante, fecha, estado, vigencia } = pase.data;
  const comun = { titulo: nombreDe(estudiante), detalle: `${estudiante.grupo ?? ''} · Solo el ${fechaDia(fecha)}` };

  if (!codigo) {
    return (
      <TarjetaPase {...comun} tercero badge={<BadgeEstado estado="vencido" texto="No disponible" />}>
        <PaseSinCodigo icono="⊘" titulo="Este pase no está disponible">
          {MOTIVO[estado]}
        </PaseSinCodigo>
      </TarjetaPase>
    );
  }
  return (
    <div className="pases">
      <TarjetaPase
        {...comun}
        tercero
        badge={<BadgeEstado estado="presente" texto="Temporal" />}
        pie={<p className="pase__recordatorio">▲ Debe presentar su documento de identidad físico</p>}
      >
        <CodigoQR valor={codigo} etiqueta={`Código QR temporal de ${nombreDe(tercero)}`} />
        <p className="t-etiqueta t-sutil">TERCERO AUTORIZADO</p>
        <p className="t-h3">{nombreDe(tercero)}</p>
        <p className="t-pequeno t-suave">
          {documentoDe(tercero)} · {parentescoDe(tercero)}
        </p>
        {vigencia && <p className="t-pequeno t-suave">Sirve ese día hasta las {vigencia.validoHasta}</p>}
      </TarjetaPase>
      <button
        type="button"
        className="boton boton--secundario"
        disabled={compartir.isPending}
        onClick={() => compartir.mutate({ codigo, tercero: nombreDe(tercero), fecha: fechaLarga(fecha) })}
      >
        ⇪ Compartir con {tercero.nombres}
      </button>
      {compartir.data === 'descargado' && (
        <Alerta nivel="exito" titulo="Se descargó la imagen del pase">
          Envíasela a {tercero.nombres} por el medio que prefieras.
        </Alerta>
      )}
      {compartir.isError && (
        <Alerta nivel="advertencia" titulo="No se pudo crear la imagen">
          Toma una captura de esta pantalla y envíasela a {tercero.nombres}.
        </Alerta>
      )}
    </div>
  );
}
