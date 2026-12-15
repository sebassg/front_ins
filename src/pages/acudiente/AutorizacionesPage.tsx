import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { pasesApi } from '../../api/pases';
import type { Autorizacion, AutorizacionConAviso } from '../../api/tipos';
import { Alerta } from '../../components/Alerta';
import { BadgeEstado, type VarianteBadge } from '../../components/BadgeEstado';
import { Cargando } from '../../components/Cargando';
import { useEncabezado } from '../../components/encabezado';
import { nombreDe } from '../../grupos/etiquetas';
import { fechaDia } from '../../grupos/horario';
import { horaDe, parentescoDe } from '../../pases/formato';

const BADGE: Record<Autorizacion['estado'], { estado: VarianteBadge; texto: string }> = {
  VIGENTE: { estado: 'vigente', texto: 'Vigente' },
  USADA: { estado: 'usado', texto: 'Usada' },
  CANCELADA: { estado: 'usado', texto: 'Cancelada' },
  VENCIDA: { estado: 'vencido', texto: 'Vencida' },
};

/** «Mis autorizaciones» (F3; HU05-E7): las próximas, con su pase y «Cancelar», y las anteriores. */
export function AutorizacionesPage() {
  useEncabezado({ titulo: 'Mis autorizaciones' });
  const queryClient = useQueryClient();
  const lista = useQuery({
    queryKey: ['autorizaciones'],
    queryFn: ({ signal }) => pasesApi.autorizaciones(signal),
  });
  const cancelacion = useMutation({
    mutationFn: pasesApi.cancelar,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['autorizaciones'] }),
  });

  if (lista.isPending) return <Cargando />;
  if (!lista.data) return <Alerta nivel="advertencia" titulo={lista.error.message} />;
  const proximas = lista.data.filter((a) => a.estado === 'VIGENTE').reverse();
  const anteriores = lista.data.filter((a) => a.estado !== 'VIGENTE');

  return (
    <>
      {cancelacion.data && <Cancelada resultado={cancelacion.data} />}
      {cancelacion.error && <Alerta nivel="advertencia" titulo={cancelacion.error.message} />}
      {lista.data.length === 0 && (
        <Alerta nivel="info" titulo="Aún no has autorizado a nadie">
          Si un día no puedes recoger a tu estudiante, autoriza aquí a otra persona con anticipación.
        </Alerta>
      )}
      {proximas.length > 0 && (
        <section className="grupo-tarjetas" aria-label="Próximas">
          <h2 className="t-etiqueta t-sutil">PRÓXIMAS</h2>
          {proximas.map((a) => (
            <Proxima
              key={a.uuid}
              autorizacion={a}
              ocupada={cancelacion.isPending}
              onCancelar={() => cancelacion.mutate(a.uuid)}
            />
          ))}
        </section>
      )}
      {anteriores.length > 0 && (
        <section className="grupo-tarjetas" aria-label="Anteriores">
          <h2 className="t-etiqueta t-sutil">ANTERIORES</h2>
          {anteriores.map((a) => (
            <article key={a.uuid} className="tarjeta">
              <Resumen autorizacion={a} />
            </article>
          ))}
        </section>
      )}
      <div className="espaciador" />
      <Link className="boton boton--primario" to="/autorizar/nueva">
        ⊕ Autorizar a {lista.data.length === 0 ? 'un tercero' : 'otra persona'}
      </Link>
    </>
  );
}

function Resumen({ autorizacion: a }: { autorizacion: Autorizacion }) {
  return (
    <div className="tarjeta__fila">
      <div className="fila-estudiante__info">
        <p className="tarjeta__titulo">{nombreDe(a.tercero)}</p>
        <p className="t-pequeno t-suave">
          {parentescoDe(a.tercero)} · {fechaDia(a.fecha)} ·{' '}
          {a.usadaEn
            ? `recogió a ${a.estudiante.nombres} a las ${horaDe(a.usadaEn)}`
            : `para ${nombreDe(a.estudiante)}`}
        </p>
      </div>
      <BadgeEstado {...BADGE[a.estado]} />
    </div>
  );
}

function Proxima({
  autorizacion: a,
  ocupada,
  onCancelar,
}: {
  autorizacion: Autorizacion;
  ocupada: boolean;
  onCancelar: () => void;
}) {
  // Cancelar revoca el pase al instante: se pide confirmar en el mismo sitio.
  const [confirmando, setConfirmando] = useState(false);
  return (
    <article className="tarjeta tarjeta--acciones" aria-label={nombreDe(a.tercero)}>
      <Resumen autorizacion={a} />
      {confirmando ? (
        <>
          <p className="t-pequeno">
            El pase de {a.tercero.nombres} dejará de servir y se avisará a la docente. ¿Cancelar la autorización?
          </p>
          <button type="button" className="boton boton--secundario" disabled={ocupada} onClick={onCancelar}>
            {ocupada ? 'Cancelando…' : 'Sí, cancelar'}
          </button>
          <button type="button" className="boton boton--terciario" onClick={() => setConfirmando(false)}>
            No, conservarla
          </button>
        </>
      ) : (
        <>
          <Link className="boton boton--secundario" to={`/autorizar/${a.uuid}`}>
            ◫ Ver y compartir el pase
          </Link>
          <button type="button" className="boton boton--terciario" onClick={() => setConfirmando(true)}>
            Cancelar autorización
          </button>
        </>
      )}
    </article>
  );
}

function Cancelada({ resultado: { autorizacion: a, docente } }: { resultado: AutorizacionConAviso }) {
  return (
    <Alerta nivel="exito" titulo="Autorización cancelada">
      El pase de {nombreDe(a.tercero)} para el {fechaDia(a.fecha)} quedó revocado.{' '}
      {docente?.avisada && `${docente.nombre} fue notificada.`}
    </Alerta>
  );
}
