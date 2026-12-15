import { useQuery } from '@tanstack/react-query';
import { gruposApi } from '../../api/grupos';
import type { SalidaDelGrupo } from '../../api/tipos';
import { useSalida } from './useSalida';

/** «9 / 23» (HU06-E1): el único dato de avance que la docente necesita. */
export function Avance({ salida }: { salida: SalidaDelGrupo }) {
  return (
    <section className="tarjeta avance" aria-label={`Salida de ${salida.grupo.nombre}`}>
      <div>
        <p className="t-etiqueta t-sutil">SALIDA</p>
        <p className="avance__dato">{salida.vigencia?.horaSalida ?? 'Sin clase'}</p>
      </div>
      <div>
        <p className="t-etiqueta t-sutil">ENTREGADOS</p>
        <p className="avance__dato">
          {salida.entregados} / {salida.total}
        </p>
      </div>
    </section>
  );
}

export function AvanceDeMisGrupos() {
  const grupos = useQuery({ queryKey: ['grupos'], queryFn: ({ signal }) => gruposApi.listar(signal) });
  return grupos.data?.map((g) => <AvanceDe key={g.id} id={g.id} />);
}

function AvanceDe({ id }: { id: string }) {
  const { data } = useSalida(id);
  return data ? <Avance salida={data} /> : null;
}
