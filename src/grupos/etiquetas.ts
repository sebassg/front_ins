import { MOTIVOS_CAMBIO, type CambioDelGrupo, type Titular } from '../api/tipos';
import type { Asiento } from '../components/HistorialCambios';
import { fechaCorta, fechaDia } from './horario';

export const nombreDe = (t: Pick<Titular, 'nombres' | 'apellidos'>) => `${t.nombres} ${t.apellidos}`;

const texto = (v: unknown) => (typeof v === 'string' && v ? v : null);

/**
 * HU38-E3, HU32-E3: cada cambio del grupo, a nombre de quien lo hizo. La
 * bitácora guarda a la titular por su uuid; `docentes` traduce los que
 * conocemos a su nombre.
 */
export function asientoDelGrupo(c: CambioDelGrupo, docentes: Map<string, string>): Asiento {
  const d = c.detalle ?? {};
  const autor = c.autor ? `${c.autor} (Personal administrativo)` : 'Instalación';
  const docente = (v: unknown) => {
    const uuid = texto(v);
    return uuid ? (docentes.get(uuid) ?? 'otra docente') : 'sin titular';
  };
  switch (c.accion) {
    case 'GRUPO_CREADO':
      return {
        fecha: c.fecha,
        titulo: 'Grupo creado',
        detalle: [autor, texto(d.horario)].filter(Boolean).join(' · '),
      };
    case 'GRUPO_ACTUALIZADO':
      return {
        fecha: c.fecha,
        titulo: 'Cambio de nombre',
        detalle: `${autor} · ${texto(d.anterior) ?? '—'} → ${texto(d.nuevo) ?? '—'}`,
      };
    case 'HORARIO_GRUPO_ACTUALIZADO': {
      const desde = texto(d.vigenteDesde);
      return {
        fecha: c.fecha,
        titulo: 'Horario semanal cambiado',
        detalle: [
          autor,
          `${texto(d.anterior) ?? '—'} → ${texto(d.nuevo) ?? '—'}`,
          desde && `rige desde el ${fechaCorta(desde)}`,
        ]
          .filter(Boolean)
          .join(' · '),
      };
    }
    case 'GRUPO_DOCENTE_ASIGNADA':
      return {
        fecha: c.fecha,
        titulo: d.anterior ? 'Relevo de la docente titular' : 'Docente titular asignada',
        detalle: d.anterior
          ? `${autor} · ${docente(d.anterior)} → ${docente(d.nueva)}`
          : `${autor} · ${docente(d.nueva)}`,
      };
    // HU23: lo hace la titular o el personal administrativo, y la bitácora solo
    // trae el nombre: no se le pone rol.
    case 'HORA_SALIDA_MODIFICADA': {
      const dias = Array.isArray(d.dias) ? (d.dias as { fecha: string; anterior: string; nueva: string }[]) : [];
      const motivo = texto(d.detalleMotivo) ?? MOTIVOS_CAMBIO[d.motivo as keyof typeof MOTIVOS_CAMBIO];
      return {
        fecha: c.fecha,
        titulo: 'Cambio puntual de la hora de salida',
        detalle: [c.autor, ...dias.map((x) => `${fechaDia(x.fecha)}: ${x.anterior} → ${x.nueva}`), motivo]
          .filter(Boolean)
          .join(' · '),
      };
    }
    case 'AVISO_NOTIFICADO': {
      const n = typeof d.destinatarios === 'number' ? d.destinatarios : 0;
      return {
        fecha: c.fecha,
        titulo: 'Aviso del cambio de hora',
        detalle: [c.autor, `por correo a ${n} ${n === 1 ? 'persona' : 'personas'}`].filter(Boolean).join(' · '),
      };
    }
    default:
      return { fecha: c.fecha, titulo: 'Cambio en el grupo', detalle: autor };
  }
}
