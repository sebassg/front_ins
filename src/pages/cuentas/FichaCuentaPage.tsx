import { useMutation, useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { authApi } from '../../api/auth';
import { usuariosApi } from '../../api/usuarios';
import { Alerta } from '../../components/Alerta';
import { Avatar } from '../../components/Avatar';
import { BadgeEstado } from '../../components/BadgeEstado';
import { Cargando } from '../../components/Cargando';
import { useEncabezado } from '../../components/encabezado';
import { badgeCuenta, rolDeCuenta, textoUltimoIngreso } from '../../cuentas/etiquetas';
import { formatearDocumento, iniciales } from '../../estudiantes/formato';
import type { EstadoCuentaCreada } from './NuevaCuentaPage';

const FECHA = new Intl.DateTimeFormat('es-CO', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'America/Bogota',
});

function Dato({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div className="dato">
      <dt>{etiqueta}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/**
 * Ficha de una cuenta del personal (HU29-E2). Llegando desde la creación es
 * «Cuenta creada» (F8-3); sin activar, ofrece reenviar el enlace (HU33-E2).
 * «Asignarle un grupo» queda fuera hasta HU32.
 */
export function FichaCuentaPage() {
  const { uuid = '' } = useParams();
  const creada = useLocation().state as EstadoCuentaCreada | null;
  const ficha = useQuery({
    queryKey: ['cuenta', uuid],
    queryFn: ({ signal }) => usuariosApi.ficha(uuid, signal),
  });
  const reenvio = useMutation({ mutationFn: authApi.reenviarActivacion });
  const nombre = ficha.data ? `${ficha.data.nombres} ${ficha.data.apellidos}` : 'Cuenta';
  useEncabezado({ titulo: nombre, volverA: '/cuentas' });

  if (ficha.isPending) return <Cargando />;
  if (!ficha.data) {
    return (
      <>
        <Alerta nivel="advertencia" titulo={ficha.error.message}>
          Búscala de nuevo en el listado.
        </Alerta>
        <Link className="boton boton--secundario" to="/cuentas">
          Volver a Cuentas
        </Link>
      </>
    );
  }

  const c = ficha.data;
  const pendiente = c.estado === 'PENDIENTE_ACTIVACION';

  return (
    <>
      {creada && (
        <Alerta nivel="exito" titulo="Cuenta creada">
          Enviamos el enlace de activación a {creada.correo}. Vence en 72 horas.
        </Alerta>
      )}

      <section className="tarjeta ficha" aria-label="Cuenta">
        <div className="ficha__fila">
          <Avatar iniciales={iniciales(c.nombres, c.apellidos)} tipo="accion" />
          <div className="ficha__info">
            <h1 className="tarjeta__titulo">{nombre}</h1>
            <p className="t-pequeno t-suave">{rolDeCuenta(c.rol)}</p>
          </div>
        </div>
        <hr className="separador" />
        <dl className="lista-datos">
          <Dato etiqueta="Documento">
            {c.tipoDocumento} {formatearDocumento(c.numeroDocumento)}
          </Dato>
          <Dato etiqueta="Usuario">{c.usuarioInstitucional ?? '—'}</Dato>
          <Dato etiqueta="Correo">{c.correo ?? '—'}</Dato>
          <Dato etiqueta="Creada por">
            {c.creadoPor ?? 'Instalación'} · {FECHA.format(new Date(c.creadoEn))}
          </Dato>
          <Dato etiqueta="Contraseña">{c.activada ? 'Definida' : 'Sin definir'}</Dato>
          <Dato etiqueta="Último ingreso">{textoUltimoIngreso(c.ultimoIngreso)}</Dato>
          <Dato etiqueta="Estado">
            <BadgeEstado {...badgeCuenta(c.estado)} />
          </Dato>
        </dl>
      </section>

      {creada && (
        <p className="t-pequeno t-suave">
          Nadie conoce su contraseña: la define al activar la cuenta.
        </p>
      )}

      {pendiente && !creada && (
        <Alerta nivel="advertencia" titulo="Aún no activa su cuenta">
          El enlace vence 72 horas después de enviado. Si se le venció o no lo encuentra, reenvíalo.
        </Alerta>
      )}
      {reenvio.isSuccess && (
        <Alerta nivel="exito" titulo="Enlace reenviado">
          Le llegará a {c.correo} en unos minutos.
        </Alerta>
      )}
      {reenvio.isError && <Alerta nivel="advertencia" titulo={reenvio.error.message} />}
      {/* Recién creada, el enlace acaba de salir: reenviarlo es para después. */}
      {pendiente && !creada && !reenvio.isSuccess && (
        <button
          type="button"
          className="boton boton--secundario"
          onClick={() => reenvio.mutate(c.numeroDocumento)}
          disabled={reenvio.isPending}
        >
          {reenvio.isPending ? 'Reenviando…' : 'Reenviar enlace de activación'}
        </button>
      )}

      <div className="espaciador" />
      <Link className="boton boton--secundario" to="/cuentas">
        Volver a Cuentas
      </Link>
    </>
  );
}
