import { describe, expect, it } from 'vitest';
import { textoUltimoIngreso } from './etiquetas';

describe('textoUltimoIngreso (HU29-E1)', () => {
  // 1:00 a. m. del 15 de diciembre en Bogotá.
  const ahora = new Date('2026-12-15T06:00:00.000Z');
  // El espacio de «a. m.» cambia entre versiones de ICU.
  const texto = (iso: string | null) => textoUltimoIngreso(iso, ahora).replace(/\s/g, ' ');

  it('dice hoy o ayer según el día en Bogotá, no en UTC', () => {
    expect(texto('2026-12-15T05:30:00.000Z')).toBe('hoy, 12:30 a. m.');
    expect(texto('2026-12-15T04:30:00.000Z')).toBe('ayer, 11:30 p. m.');
  });

  it('antes de ayer da la fecha, y sin ingresos dice nunca', () => {
    expect(texto('2026-12-01T15:00:00.000Z')).toMatch(/^01.*dic.*2026, 10:00 a. m.$/);
    expect(texto(null)).toBe('nunca');
  });
});
