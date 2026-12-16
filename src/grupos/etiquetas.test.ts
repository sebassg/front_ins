import { describe, expect, it } from 'vitest';
import { asientoDelGrupo } from './etiquetas';

const base = { fecha: '2026-12-16T04:35:41.577Z', autor: 'Ana María Restrepo' };

describe('historial del grupo: cambios puntuales de hora (HU38-E3, HU23)', () => {
  it('dice cada día con la hora anterior y la nueva, el motivo y quién lo hizo', () => {
    const asiento = asientoDelGrupo(
      {
        ...base,
        accion: 'HORA_SALIDA_MODIFICADA',
        detalle: {
          motivo: 'REUNION_DOCENTES',
          detalleMotivo: null,
          dias: [
            { fecha: '2026-12-17', anterior: '12:00', nueva: '14:30' },
            { fecha: '2026-12-22', anterior: '11:00', nueva: '14:30' },
          ],
        },
      },
      new Map(),
    );
    expect(asiento.titulo).toBe('Cambio puntual de la hora de salida');
    expect(asiento.detalle).toBe(
      'Ana María Restrepo · jue 17 dic: 12:00 → 14:30 · mar 22 dic: 11:00 → 14:30 · Reunión de docentes',
    );
  });

  it('con «Otro», muestra el motivo escrito', () => {
    const { detalle } = asientoDelGrupo(
      {
        ...base,
        accion: 'HORA_SALIDA_MODIFICADA',
        detalle: { motivo: 'OTRO', detalleMotivo: 'Corte de agua en el barrio', dias: [] },
      },
      new Map(),
    );
    expect(detalle).toBe('Ana María Restrepo · Corte de agua en el barrio');
  });

  it('el aviso dice a cuántas personas llegó', () => {
    const asiento = asientoDelGrupo(
      { ...base, accion: 'AVISO_NOTIFICADO', detalle: { canal: 'correo', destinatarios: 1 } },
      new Map(),
    );
    expect(asiento.detalle).toBe('Ana María Restrepo · por correo a 1 persona');
  });
});
