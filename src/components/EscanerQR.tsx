import { useEffect, useRef, useState } from 'react';

type Estado = 'abriendo' | 'leyendo' | 'sin-permiso' | 'sin-camara';

/** Lado mayor de la imagen que se analiza: suficiente para un QR y rápido en un teléfono modesto. */
const LADO = 640;
const CADA_MS = 120;

/**
 * La cámara de la portería (F4 paso 2; HU06-E2). Analiza la imagen en el
 * propio dispositivo: el video nunca sale de él. Al leer un código avisa una
 * sola vez y apaga la cámara al desmontarse.
 */
export function EscanerQR({ onCodigo }: { onCodigo: (codigo: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const avisar = useRef(onCodigo);
  const [estado, setEstado] = useState<Estado>('abriendo');

  useEffect(() => {
    avisar.current = onCodigo;
  }, [onCodigo]);

  useEffect(() => {
    let activo = true;
    let flujo: MediaStream | null = null;
    let reloj: ReturnType<typeof setTimeout>;

    async function abrir() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setEstado('sin-camara');
        return;
      }
      try {
        // El lector se descarga con la cámara: quien no escanea no lo paga.
        const [{ default: leer }, camara] = await Promise.all([
          import('jsqr'),
          navigator.mediaDevices.getUserMedia({
            audio: false,
            video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
          }),
        ]);
        flujo = camara;
        const v = video.current;
        if (!activo || !v) {
          camara.getTracks().forEach((t) => t.stop());
          return;
        }
        v.srcObject = camara;
        await v.play();
        setEstado('leyendo');
        const lienzo = document.createElement('canvas');
        const ctx = lienzo.getContext('2d', { willReadFrequently: true });

        const mirar = () => {
          if (!activo || !ctx) return;
          if (v.readyState >= v.HAVE_CURRENT_DATA && v.videoWidth > 0) {
            const escala = Math.min(1, LADO / Math.max(v.videoWidth, v.videoHeight));
            lienzo.width = Math.round(v.videoWidth * escala);
            lienzo.height = Math.round(v.videoHeight * escala);
            ctx.drawImage(v, 0, 0, lienzo.width, lienzo.height);
            const { data } = ctx.getImageData(0, 0, lienzo.width, lienzo.height);
            const hallado = leer(data, lienzo.width, lienzo.height, { inversionAttempts: 'dontInvert' });
            if (hallado?.data) {
              activo = false;
              avisar.current(hallado.data);
              return;
            }
          }
          reloj = setTimeout(mirar, CADA_MS);
        };
        mirar();
      } catch (error) {
        if (!activo) return;
        const negado = error instanceof DOMException && error.name === 'NotAllowedError';
        setEstado(negado ? 'sin-permiso' : 'sin-camara');
      }
    }

    void abrir();
    return () => {
      activo = false;
      clearTimeout(reloj);
      flujo?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  if (estado === 'sin-permiso' || estado === 'sin-camara') {
    return (
      <div className="escaner" role="status">
        <p className="t-h3">{estado === 'sin-permiso' ? 'La cámara está bloqueada' : 'No se pudo abrir la cámara'}</p>
        <p className="escaner__ayuda">
          {estado === 'sin-permiso'
            ? 'Permite el uso de la cámara para este sitio en el navegador, o digita el documento del adulto.'
            : 'Digita el documento del adulto: se hace la misma verificación.'}
        </p>
      </div>
    );
  }
  return (
    <div className="escaner">
      <div className="escaner__ventana">
        {/* oxlint-disable-next-line jsx-a11y/media-has-caption -- es la cámara, no un contenido */}
        <video ref={video} playsInline muted aria-label="Vista de la cámara" />
      </div>
      <p className="escaner__ayuda" role="status">
        {estado === 'abriendo' ? 'Abriendo la cámara…' : 'Encuadra el código QR que te muestra el acudiente'}
      </p>
    </div>
  );
}
