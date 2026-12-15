import { useMemo } from 'react';
import { encode } from 'uqr';

/** El código sobre blanco puro y con su margen, para que la cámara lo lea (HU04-E4). */
export function CodigoQR({ valor, etiqueta }: { valor: string; etiqueta: string }) {
  const { trazo, lado } = useMemo(() => {
    const { data, size } = encode(valor, { ecc: 'M', border: 2 });
    const celdas = data.flatMap((fila, y) => fila.flatMap((lleno, x) => (lleno ? [`M${x} ${y}h1v1h-1z`] : [])));
    return { trazo: celdas.join(''), lado: size };
  }, [valor]);
  return (
    <svg className="qr" viewBox={`0 0 ${lado} ${lado}`} role="img" aria-label={etiqueta} shapeRendering="crispEdges">
      <rect width={lado} height={lado} fill="#fff" />
      <path d={trazo} fill="#000" />
    </svg>
  );
}
