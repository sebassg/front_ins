import { useEffect, useRef, useState } from 'react';
import type { ResultadoValidacion, Veredicto } from '../../api/tipos';
import { nombreDe } from '../../grupos/etiquetas';
import { documentoDe, parentescoDe } from '../../pases/formato';

const ASPECTO: Record<ResultadoValidacion, { clase: string; signo: string; titulo: string }> = {
  AUTORIZADO: { clase: 'ok', signo: '✓', titulo: 'Autorizado' },
  PASE_USADO: { clase: 'no', signo: '⊘', titulo: 'Pase usado' },
  NO_AUTORIZADO: { clase: 'no', signo: '▲', titulo: 'No autorizado' },
  VENCIDO: { clase: 'no', signo: '▲', titulo: 'Vencido' },
  RESTRICCION: { clase: 'alto', signo: '⊘', titulo: 'No entregar' },
};

/**
 * El veredicto a pantalla completa (F4; HU06-E2 a E6): color, signo y
 * palabra. En un bloqueo el botón de entregar queda visible y deshabilitado,
 * y nunca hay una «X»: siempre se sale con una decisión.
 */
export function PantallaVeredicto({
  veredicto,
  documento,
  ocupada,
  error,
  onEntregar,
  onSalir,
}: {
  veredicto: Veredicto;
  /** El documento digitado, si la validación fue manual. */
  documento?: string;
  ocupada: boolean;
  error: string | null;
  onEntregar: (documentoCotejado: boolean) => void;
  onSalir: () => void;
}) {
  const titulo = useRef<HTMLHeadingElement>(null);
  const [derivado, setDerivado] = useState(false);
  const [noCoincide, setNoCoincide] = useState(false);
  useEffect(() => titulo.current?.focus(), [noCoincide]);

  const { adulto, estudiante, tipo, manual } = veredicto;
  const autorizado = veredicto.resultado === 'AUTORIZADO' && !noCoincide;
  const tercero = tipo !== null && tipo !== 'TITULAR';
  const aspecto = ASPECTO[noCoincide ? 'NO_AUTORIZADO' : veredicto.resultado];

  return (
    <section className={`veredicto veredicto--${aspecto.clase}`} role="alertdialog" aria-labelledby="veredicto-titulo">
      <div className="veredicto__cuerpo">
        <p className="veredicto__signo" aria-hidden="true">
          {aspecto.signo}
        </p>
        <h1 id="veredicto-titulo" ref={titulo} tabIndex={-1} className="veredicto__titulo">
          {autorizado && tercero ? 'Tercero autorizado' : aspecto.titulo}
        </h1>
        {!autorizado && (
          <p className="veredicto__motivo">
            {noCoincide ? 'El documento físico no coincide con el de la autorización' : veredicto.motivo}
          </p>
        )}

        {(adulto || documento) && (
          <dl className="veredicto__ficha">
            {adulto && (
              <>
                <dt>{autorizado ? 'Entregar a' : 'Presentó'}</dt>
                <dd>{nombreDe(adulto)}</dd>
                <dt>Vínculo</dt>
                <dd>
                  {tercero ? 'Tercero' : 'Acudiente titular'} · {parentescoDe(adulto)}
                  {manual && ' · validado a mano'}
                </dd>
              </>
            )}
            {veredicto.autorizo && (
              <>
                <dt>Autorizó</dt>
                <dd>{veredicto.autorizo} (titular)</dd>
              </>
            )}
            {!tercero && (
              <>
                <dt>Documento</dt>
                <dd>{adulto ? documentoDe(adulto) : documento}</dd>
              </>
            )}
          </dl>
        )}
        {estudiante && (
          <dl className="veredicto__ficha">
            <dt>Estudiante</dt>
            <dd>{nombreDe(estudiante)}</dd>
            {estudiante.grupo && (
              <>
                <dt>Grupo</dt>
                <dd>{estudiante.grupo}</dd>
              </>
            )}
          </dl>
        )}
        {autorizado && tercero && adulto && (
          <p className="veredicto__ficha">
            <b>▲ Verifica el documento físico</b>
            <br />
            Debe coincidir con <b>{documentoDe(adulto)}</b>
          </p>
        )}
        {error && (
          <p className="veredicto__ficha" role="alert">
            {error}
          </p>
        )}
        {derivado && (
          <p className="veredicto__ficha" role="status">
            <b>No entregues al estudiante.</b>
            <br />
            Acompaña al adulto a coordinación: allí revisan el caso. El intento quedó en la bitácora.
          </p>
        )}
      </div>

      <div className="veredicto__acciones">
        {autorizado ? (
          <>
            <button
              type="button"
              className="boton boton--sobre-color"
              disabled={ocupada}
              onClick={() => onEntregar(tercero)}
            >
              {ocupada ? 'Registrando…' : tercero ? 'Documento verificado · Entregar' : 'Confirmar entrega'}
            </button>
            <button
              type="button"
              className="boton boton--borde-claro"
              disabled={ocupada}
              onClick={tercero ? () => setNoCoincide(true) : onSalir}
            >
              {tercero ? 'No coincide' : 'Cancelar'}
            </button>
          </>
        ) : (
          <>
            <button type="button" className="boton boton--apagado" disabled>
              Confirmar entrega
            </button>
            {derivado ? (
              <button type="button" className="boton boton--sobre-color" onClick={onSalir}>
                Atender al siguiente
              </button>
            ) : (
              <>
                <button type="button" className="boton boton--sobre-color" onClick={() => setDerivado(true)}>
                  Derivar a coordinación
                </button>
                <button type="button" className="boton boton--borde-claro" onClick={onSalir}>
                  Volver a validar
                </button>
              </>
            )}
          </>
        )}
      </div>
    </section>
  );
}
