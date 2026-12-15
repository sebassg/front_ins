import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { gruposApi } from '../../api/grupos';
import type { GrupoDetalle } from '../../api/tipos';
import { Alerta } from '../../components/Alerta';
import { CampoSelector } from '../../components/Campo';
import { Cargando } from '../../components/Cargando';
import { ProximosCambios } from '../../components/ProximosCambios';
import { useEncabezado } from '../../components/encabezado';
import { fechaCorta, horaEfectiva, hoyISO } from '../../grupos/horario';

/**
 * «Hora salida» de la docente (F7 pasos 1 y 7; HU23-E1): la hora de salida de
 * hoy, el horario semanal y los próximos cambios de su grupo, y la entrada
 * para cambiar la hora de unos días. Con varios grupos, elige cuál.
 */
export function HoraSalidaPage() {
  useEncabezado({ titulo: 'Hora salida', volverA: '' });
  const grupos = useQuery({ queryKey: ['grupos'], queryFn: ({ signal }) => gruposApi.listar(signal) });
  const [elegido, setElegido] = useState<string | null>(null);
  const id = elegido ?? grupos.data?.[0]?.id ?? null;
  const detalle = useQuery({
    queryKey: ['grupo', id],
    queryFn: ({ signal }) => gruposApi.detalle(id!, signal),
    enabled: id !== null,
  });

  if (grupos.isPending) return <Cargando />;
  if (grupos.isError) return <Alerta nivel="advertencia" titulo={grupos.error.message} />;
  if (grupos.data.length === 0) {
    return (
      <Alerta nivel="info" titulo="Aún no tienes un grupo asignado">
        La hora de salida la cambia la docente titular del grupo o el personal administrativo.
      </Alerta>
    );
  }

  return (
    <>
      {grupos.data.length > 1 && (
        <CampoSelector etiqueta="Grupo" value={id ?? ''} onChange={(e) => setElegido(e.target.value)}>
          {grupos.data.map((g) => (
            <option key={g.id} value={g.id}>
              {g.nombre}
            </option>
          ))}
        </CampoSelector>
      )}
      {detalle.isPending ? (
        <Cargando />
      ) : detalle.isError ? (
        <Alerta nivel="advertencia" titulo={detalle.error.message} />
      ) : (
        <Hoy grupo={detalle.data} />
      )}
    </>
  );
}

function Hoy({ grupo }: { grupo: GrupoDetalle }) {
  const hoy = hoyISO();
  const hora = horaEfectiva(grupo, hoy);
  const cambiada = grupo.proximosCambios.some((c) => c.fecha === hoy);
  return (
    <>
      <section className="tarjeta" aria-label="Hoy">
        <p className="t-etiqueta t-sutil">
          {grupo.nombre.toUpperCase()} · HOY, {fechaCorta(hoy).toUpperCase()}
        </p>
        <p className="t-h1">{hora ?? 'Sin clase'}</p>
        <p className="t-pequeno t-suave">
          {cambiada ? 'Hoy hay un cambio de hora. ' : ''}Horario semanal: {grupo.horarioResumido}
        </p>
      </section>
      <ProximosCambios cambios={grupo.proximosCambios} />
      <div className="espaciador" />
      <Link className="boton boton--primario" to={`/hora-salida/${grupo.id}/cambiar`}>
        ◷ Cambiar la hora de unos días
      </Link>
    </>
  );
}
