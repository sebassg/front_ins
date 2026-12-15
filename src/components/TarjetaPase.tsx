import type { ReactNode } from 'react';

/**
 * «Pase» (Figma F2 y F3): cabecera con el estudiante, cuerpo con el código o
 * el motivo por el que no hay, y pie. El del tercero lleva la cabecera de
 * otro color, para que no se confunda con el del titular (HU05-E4).
 */
export function TarjetaPase({
  titulo,
  detalle,
  badge,
  tercero = false,
  children,
  pie,
}: {
  titulo: string;
  detalle: string;
  badge: ReactNode;
  tercero?: boolean;
  children: ReactNode;
  pie?: ReactNode;
}) {
  return (
    <section className={`pase${tercero ? ' pase--tercero' : ''}`} aria-label={`Pase de ${titulo}`}>
      <header className="pase__cabecera">
        <div>
          <h2 className="pase__estudiante">{titulo}</h2>
          <p className="pase__detalle">{detalle}</p>
        </div>
        {badge}
      </header>
      <div className="pase__cuerpo">{children}</div>
      {pie && <footer className="pase__pie">{pie}</footer>}
    </section>
  );
}

/** Lo que va en lugar del código cuando el pase ya no sirve. */
export function PaseSinCodigo({ icono, titulo, children }: { icono: string; titulo: string; children?: ReactNode }) {
  return (
    <>
      <p className="pase__sello" aria-hidden="true">
        {icono}
      </p>
      <p className="t-h2">{titulo}</p>
      {children && <p className="t-pequeno t-suave">{children}</p>}
    </>
  );
}

export function DatoDePase({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div>
      <p className="t-etiqueta t-sutil">{etiqueta}</p>
      <p className="pase__valor">{valor}</p>
    </div>
  );
}
