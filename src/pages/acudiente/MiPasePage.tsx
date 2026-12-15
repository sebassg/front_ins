import type { PaseDeHoy } from '../../api/tipos';
import { Alerta } from '../../components/Alerta';
import { BadgeEstado } from '../../components/BadgeEstado';
import { Cargando } from '../../components/Cargando';
import { CodigoQR } from '../../components/CodigoQR';
import { DatoDePase, PaseSinCodigo, TarjetaPase } from '../../components/TarjetaPase';
import { useEncabezado } from '../../components/encabezado';
import { nombreDe } from '../../grupos/etiquetas';
import { fechaDia, hoyISO } from '../../grupos/horario';
import { documentoDe, fechaLarga, horaDe, parentescoDe } from '../../pases/formato';
import { usePasesDeHoy } from '../../pases/usePasesDeHoy';

/**
 * «Mi pase» (F2; HU04): el pase de hoy de cada estudiante a cargo, ya
 * generado. Va sobre fondo oscuro para aislar el código (HU04-E4).
 */
export function MiPasePage() {
  useEncabezado({ titulo: 'Mi pase' });
  const pases = usePasesDeHoy();

  if (pases.isPending) return <Cargando />;
  // Sin conexión en la fila se sigue mostrando el último pase recibido.
  if (!pases.data) return <Alerta nivel="advertencia" titulo={pases.error.message} />;
  if (pases.data.length === 0) return <SinEstudiantes />;
  const alguno = pases.data.some((p) => p.codigo && p.jornada === hoyISO());
  return (
    <div className="pases">
      {alguno && <p className="pases__aviso">☼ Sube el brillo de tu pantalla para que el código se lea mejor.</p>}
      {pases.data.map((p) => (
        <Pase key={p.estudiante.uuid} pase={p} onActualizar={() => void pases.refetch()} />
      ))}
    </div>
  );
}

/** HU04-E6. */
export function SinEstudiantes() {
  return (
    <Alerta nivel="info" titulo="No tienes estudiantes activos a tu cargo">
      Si crees que es un error, comunícate con la secretaría de la institución.
    </Alerta>
  );
}

function Pase({ pase, onActualizar }: { pase: PaseDeHoy; onActualizar: () => void }) {
  const { estudiante, portador, vigencia } = pase;
  const comun = { titulo: nombreDe(estudiante), detalle: estudiante.grupo ?? 'Sin grupo' };

  // HU04-E2: una pestaña abierta desde ayer no puede parecer el pase de hoy.
  if (pase.jornada !== hoyISO()) {
    return (
      <>
        <TarjetaPase {...comun} badge={<BadgeEstado estado="vencido" />}>
          <PaseSinCodigo icono="▲" titulo="Pase vencido">
            Era para el {fechaLarga(pase.jornada)}. El pase vale solo durante la jornada de su fecha.
          </PaseSinCodigo>
        </TarjetaPase>
        <button type="button" className="boton boton--primario" onClick={onActualizar}>
          Ver el pase de hoy
        </button>
      </>
    );
  }

  switch (pase.estado) {
    case 'VIGENTE':
      return (
        <TarjetaPase
          {...comun}
          badge={<BadgeEstado estado="vigente" />}
          pie={
            <>
              <DatoDePase etiqueta="VÁLIDO HASTA" valor={vigencia?.validoHasta ?? '—'} />
              <DatoDePase etiqueta="SALIDA" valor={vigencia?.horaSalida ?? '—'} />
              <DatoDePase etiqueta="HOY" valor={fechaDia(pase.jornada)} />
            </>
          }
        >
          {pase.codigo && <CodigoQR valor={pase.codigo} etiqueta={`Código QR para retirar a ${estudiante.nombres}`} />}
          <p className="t-etiqueta t-sutil">PRESENTA ESTE CÓDIGO</p>
          <p className="t-h3">{nombreDe(portador)}</p>
          <p className="t-pequeno t-suave">
            {documentoDe(portador)} · {parentescoDe(portador)}
          </p>
        </TarjetaPase>
      );
    case 'USADO':
      return (
        <>
          {pase.entrega && (
            <Alerta nivel="exito" titulo={`${estudiante.nombres} salió a las ${horaDe(pase.entrega.momento)}`}>
              Fue entregado a {pase.entrega.adulto}. Quedó registrado en la bitácora.
            </Alerta>
          )}
          <TarjetaPase {...comun} badge={<BadgeEstado estado="usado" />}>
            <PaseSinCodigo icono="⊘" titulo="Pase usado">
              Este código no vuelve a validar. El próximo día de clase tendrás uno nuevo automáticamente.
            </PaseSinCodigo>
          </TarjetaPase>
        </>
      );
    case 'VENCIDO':
      return (
        <TarjetaPase {...comun} badge={<BadgeEstado estado="vencido" />}>
          <PaseSinCodigo icono="▲" titulo="Pase vencido">
            Servía hasta las {vigencia?.validoHasta} de hoy. Si {estudiante.nombres} sigue en la institución, comunícate
            con coordinación.
          </PaseSinCodigo>
        </TarjetaPase>
      );
    case 'SIN_CLASE':
      return (
        <TarjetaPase {...comun} badge={<BadgeEstado estado="pendiente" texto="Sin clase" />}>
          <PaseSinCodigo icono="◷" titulo="Hoy no hay clase">
            El próximo día de clase tu pase estará aquí, ya listo.
          </PaseSinCodigo>
        </TarjetaPase>
      );
    case 'BLOQUEADO':
      // HU04-E5: no se explica la medida; eso lo hace coordinación en persona.
      return (
        <TarjetaPase {...comun} badge={<BadgeEstado estado="bloqueado" />}>
          <PaseSinCodigo icono="⊘" titulo="No se puede generar el pase">
            Comunícate con coordinación: allí te indican los pasos a seguir.
          </PaseSinCodigo>
        </TarjetaPase>
      );
  }
}
