import type { CambioDelGrupo, Titular } from '../api/tipos';
import type { Asiento } from '../components/HistorialCambios';
import { fechaCorta } from './horario';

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
    default:
      return { fecha: c.fecha, titulo: 'Cambio en el grupo', detalle: autor };
  }
}
