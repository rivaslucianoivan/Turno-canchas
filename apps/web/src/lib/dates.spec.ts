import { describe, expect, it } from 'vitest';
import { daysFrom, isIsoDate, venueDateOf } from './dates';

describe('venueDateOf', () => {
  it('usa el día de la cancha aunque en UTC ya sea el siguiente', () => {
    expect(venueDateOf(new Date('2030-01-13T02:00:00Z'))).toBe('2030-01-12');
    expect(venueDateOf(new Date('2030-01-13T03:00:00Z'))).toBe('2030-01-13');
  });
});

describe('daysFrom', () => {
  it('cruza el fin de mes y de año', () => {
    expect(daysFrom('2026-12-30', 4)).toEqual([
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
    ]);
  });
});

describe('isIsoDate', () => {
  it('acepta una fecha real', () => {
    expect(isIsoDate('2028-02-29')).toBe(true);
  });

  it.each([undefined, '', '2030-02-30', '2030-13-01', '12/01/2030', '2030-1-2'])(
    'rechaza %s',
    (value) => {
      expect(isIsoDate(value)).toBe(false);
    },
  );
});
