import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { ApiError } from '../../api/client';
import { entregasApi } from '../../api/pases';
import type { EntregaRegistrada, Presentado, Veredicto } from '../../api/tipos';
import { Alerta } from '../../components/Alerta';
import { BadgeEstado, type VarianteBadge } from '../../components/BadgeEstado';
import { Campo } from '../../components/Campo';
import { Cargando } from '../../components/Cargando';
import { EscanerQR } from '../../components/EscanerQR';
import { useEncabezado } from '../../components/encabezado';
import { nombreDe } from '../../grupos/etiquetas';
import { documentoSchema, type DocumentoForm } from '../../pases/esquemas';
import { horaDe } from '../../pases/formato';
import { sonar } from '../../pases/tono';
import { AvanceDeMisGrupos } from './AvanceDeMisGrupos';
import { PantallaVeredicto } from './PantallaVeredicto';

const BADGE: Record<Veredicto['resultado'], { estado: VarianteBadge; texto: string }> = {
  AUTORIZADO: { estado: 'vigente', texto: 'Autorizado' },
  PASE_USADO: { estado: 'usado', texto: 'Ya salió' },
  NO_AUTORIZADO: { estado: 'vencido', texto: 'No autorizado' },
  VENCIDO: { estado: 'vencido', texto: 'Vencido' },
  RESTRICCION: { estado: 'restriccion', texto: 'No entregar' },
};

/**
 * «Escanear» (F4; HU06), la entrada de la docente: escanear, ver y confirmar.
 * Si la cámara falla, digitar el documento hace la misma verificación (HU06-E8).
 */
export function EscanearPage() {
  const queryClient = useQueryClient();
  const [modo, setModo] = useState<'camara' | 'documento'>('camara');
  const [presentado, setPresentado] = useState<Presentado | null>(null);
  const [elegido, setElegido] = useState<Veredicto | null>(null);
  const [entrega, setEntrega] = useState<EntregaRegistrada | null>(null);
  useEncabezado({ titulo: modo === 'camara' ? 'Escanear pase' : 'Digitar documento', pleno: modo === 'camara' && !presentado });

  const validacion = useMutation({
    mutationFn: entregasApi.validar,
    onSuccess: (veredictos) => {
      // Con varios hermanos, primero se elige a quién se entrega.
      const unico = veredictos.length === 1 ? veredictos[0] : null;
      setElegido(unico);
      sonar(veredictos.some((v) => v.resultado === 'AUTORIZADO'));
    },
  });
  const registro = useMutation({
    mutationFn: entregasApi.entregar,
    onSuccess: (hecha) => {
      setEntrega(hecha);
      void queryClient.invalidateQueries({ queryKey: ['salida'] });
    },
    onError: (error) => {
      // Alguien entregó antes, o se canceló: el veredicto nuevo lo explica.
      if (error instanceof ApiError && error.status === 409 && presentado) validacion.mutate(presentado);
    },
  });

  const validar = (p: Presentado) => {
    setPresentado(p);
    setElegido(null);
    validacion.mutate(p);
  };
  const reiniciar = () => {
    setPresentado(null);
    setElegido(null);
    setEntrega(null);
    validacion.reset();
    registro.reset();
    setModo('camara');
  };

  if (entrega) return <Entregada entrega={entrega} onSiguiente={reiniciar} />;

  if (presentado && elegido) {
    const documento = 'documento' in presentado ? presentado.documento : undefined;
    return (
      <PantallaVeredicto
        key={`${elegido.resultado}-${elegido.estudiante?.uuid}`}
        veredicto={elegido}
        documento={documento}
        ocupada={registro.isPending || validacion.isPending}
        error={registro.error && !validacion.isPending ? registro.error.message : null}
        onEntregar={(documentoCotejado) =>
          registro.mutate({ ...presentado, estudianteUuid: elegido.estudiante?.uuid, documentoCotejado })
        }
        onSalir={reiniciar}
      />
    );
  }

  if (presentado && validacion.isPending) return <Cargando />;

  if (presentado && validacion.data) {
    return (
      <>
        <h1 className="t-h3">¿A quién recoge?</h1>
        <ul className="lista">
          {validacion.data.map((v, i) => (
            <li key={`${v.estudiante?.uuid}-${i}`}>
              <button type="button" className="fila-estudiante fila-boton" onClick={() => setElegido(v)}>
                <span className="fila-estudiante__info">
                  <span className="fila-estudiante__nombre">{v.estudiante && nombreDe(v.estudiante)}</span>
                  <span className="fila-estudiante__detalle">{v.estudiante?.grupo}</span>
                </span>
                <BadgeEstado {...BADGE[v.resultado]} />
              </button>
            </li>
          ))}
        </ul>
        <div className="espaciador" />
        <button type="button" className="boton boton--secundario" onClick={reiniciar}>
          Volver al escáner
        </button>
      </>
    );
  }

  const fallo = validacion.error?.message ?? null;
  if (modo === 'documento') {
    return <DigitarDocumento fallo={fallo} onValidar={(d) => validar({ documento: d })} onVolver={reiniciar} />;
  }
  if (fallo) {
    return (
      <>
        <Alerta nivel="advertencia" titulo={fallo}>
          No se pudo verificar el pase. No entregues al estudiante hasta validarlo.
        </Alerta>
        <button type="button" className="boton boton--primario" onClick={reiniciar}>
          Escanear de nuevo
        </button>
      </>
    );
  }
  return (
    <>
      <EscanerQR onCodigo={(codigo) => validar({ codigo: codigo.slice(0, 200) })} />
      <div className="escaner__pie">
        <button type="button" className="boton boton--sobre-color" onClick={() => setModo('documento')}>
          Digitar documento
        </button>
      </div>
    </>
  );
}

function DigitarDocumento({
  fallo,
  onValidar,
  onVolver,
}: {
  fallo: string | null;
  onValidar: (documento: string) => void;
  onVolver: () => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DocumentoForm>({ resolver: zodResolver(documentoSchema), defaultValues: { documento: '' } });
  return (
    <form className="formulario" onSubmit={handleSubmit((f) => onValidar(f.documento))} noValidate>
      <Alerta nivel="info" titulo="Validación sin código">
        Se hace la misma verificación que con el escáner y queda registrada como manual.
      </Alerta>
      {fallo && <Alerta nivel="advertencia" titulo={fallo} />}
      <Campo
        etiqueta="Número de documento del adulto"
        inputMode="numeric"
        autoComplete="off"
        error={errors.documento?.message}
        {...register('documento')}
      />
      <p className="t-pequeno t-suave">
        Úsalo si la cámara no enfoca, hay poca luz o el adulto no puede mostrar el código.
      </p>
      <button type="submit" className="boton boton--primario">
        Validar
      </button>
      <button type="button" className="boton boton--terciario" onClick={onVolver}>
        Volver al escáner
      </button>
    </form>
  );
}

function Entregada({ entrega, onSiguiente }: { entrega: EntregaRegistrada; onSiguiente: () => void }) {
  useEncabezado({ titulo: 'Entrega registrada' });
  return (
    <>
      <Alerta nivel="exito" titulo={`${nombreDe(entrega.estudiante)} · salió a las ${horaDe(entrega.momento)}`}>
        Entregado a {entrega.adulto}. Quedó registrado a tu nombre en la bitácora.
      </Alerta>
      <AvanceDeMisGrupos />
      <div className="espaciador" />
      <button type="button" className="boton boton--primario" onClick={onSiguiente}>
        ⊡ Escanear siguiente
      </button>
    </>
  );
}
