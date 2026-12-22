import { describe, expect, it } from 'vitest';
import { dayParts, formatLongDate, formatPrice, formatTimeRange } from './format';

describe('formatos', () => {
  it('muestra precios en pesos y oculta los centavos si son cero', () => {
    // Intl separa el signo con un espacio especial que no corta la línea.
    expect(formatPrice('56000.00').replace(/\s/g, ' ')).toBe('$ 56.000');
    expect(formatPrice('1234.50').replace(/\s/g, ' ')).toBe('$ 1.234,50');
  });

  it('muestra horarios en hora de la cancha, con la medianoche como 00:00', () => {
    expect(formatTimeRange('2030-01-13T02:00:00.000Z', '2030-01-13T03:00:00.000Z')).toBe(
      '23:00 a 00:00',
    );
  });

  it('muestra la fecha del día de la cancha', () => {
    expect(formatLongDate('2030-01-13T02:00:00.000Z')).toBe('sábado, 12 de enero');
    expect(dayParts('2030-01-12')).toEqual({ weekday: 'sáb', day: 12, month: 'ene' });
  });
});
