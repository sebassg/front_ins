import { encode } from 'uqr';

/**
 * HU05-E4: el pase del tercero como imagen, para enviárselo. Lleva el código,
 * el nombre del tercero y la fecha; no lleva el nombre del menor, porque la
 * imagen sale de la aplicación (RNF-03).
 */
export async function imagenDelPase(codigo: string, tercero: string, fecha: string): Promise<File> {
  const { data, size } = encode(codigo, { ecc: 'M', border: 4 });
  const ancho = 720;
  const modulo = Math.floor(ancho / size);
  const margen = Math.floor((ancho - modulo * size) / 2);
  const lienzo = document.createElement('canvas');
  lienzo.width = ancho;
  lienzo.height = ancho + 190;
  const ctx = lienzo.getContext('2d');
  if (!ctx) throw new Error('El navegador no permite crear la imagen');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, lienzo.width, lienzo.height);
  ctx.fillStyle = '#000000';
  data.forEach((fila, y) =>
    fila.forEach((lleno, x) => {
      if (lleno) ctx.fillRect(margen + x * modulo, margen + y * modulo, modulo, modulo);
    }),
  );
  ctx.textAlign = 'center';
  const linea = (texto: string, y: number, fuente: string) => {
    ctx.font = fuente;
    ctx.fillText(texto, ancho / 2, y, ancho - 48);
  };
  linea(`Pase temporal de ${tercero}`, ancho + 30, '700 34px sans-serif');
  linea(`Solo el ${fecha}`, ancho + 80, '600 30px sans-serif');
  linea('Presenta también tu documento de identidad físico', ancho + 130, '400 26px sans-serif');
  const blob = await new Promise<Blob | null>((listo) => lienzo.toBlob(listo, 'image/png'));
  if (!blob) throw new Error('El navegador no permite crear la imagen');
  return new File([blob], 'pase-temporal.png', { type: 'image/png' });
}

/** Abre el menú de compartir del teléfono; si no lo hay, descarga la imagen. */
export async function compartirPase(
  codigo: string,
  tercero: string,
  fecha: string,
): Promise<'compartido' | 'descargado' | 'cancelado'> {
  const archivo = await imagenDelPase(codigo, tercero, fecha);
  if (navigator.canShare?.({ files: [archivo] })) {
    try {
      await navigator.share({ files: [archivo], title: 'Pase temporal de retiro' });
      return 'compartido';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelado';
      // Sin permiso para compartir: queda la descarga.
    }
  }
  const url = URL.createObjectURL(archivo);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = archivo.name;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'descargado';
}
