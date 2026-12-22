import { describe, expect, it } from 'vitest';
import { buildSlots, findSlot, overlaps } from './slots.js';

const football = { opensAt: '10:00', closesAt: '24:00', slotMinutes: 60 };
const padel = { opensAt: '08:00', closesAt: '23:00', slotMinutes: 90 };

describe('buildSlots', () => {
  it('cubre desde la apertura hasta el cierre, en hora de la cancha', () => {
    const slots = buildSlots(football, '2030-01-12');

    expect(slots).toHaveLength(14);
    // 10:00 en Argentina son las 13:00 en UTC.
    expect(slots[0].startsAt.toISOString()).toBe('2030-01-12T13:00:00.000Z');
    // El último termina a la medianoche, que en UTC ya es el día siguiente.
    expect(slots[13].endsAt.toISOString()).toBe('2030-01-13T03:00:00.000Z');
  });

  it('encadena los turnos sin huecos ni superposiciones', () => {
    const slots = buildSlots(padel, '2030-01-12');

    expect(slots).toHaveLength(10);
    slots.slice(1).forEach((slot, index) => {
      expect(slot.startsAt).toEqual(slots[index].endsAt);
    });
  });

  it('descarta el último turno si no entra completo', () => {
    const slots = buildSlots({ ...padel, closesAt: '10:59' }, '2030-01-12');

    expect(slots).toHaveLength(1);
  });
});

describe('findSlot', () => {
  it('encuentra un turno nocturno aunque en UTC sea otro día', () => {
    const slot = findSlot(football, new Date('2030-01-12T23:00:00-03:00'));

    expect(slot?.endsAt.toISOString()).toBe('2030-01-13T03:00:00.000Z');
  });

  it.each([
    ['a mitad de un turno', '2030-01-12T20:30:00-03:00'],
    ['antes de abrir', '2030-01-12T09:00:00-03:00'],
    ['al cierre', '2030-01-13T00:00:00-03:00'],
  ])('no acepta un horario %s', (_case, startsAt) => {
    expect(findSlot(football, new Date(startsAt))).toBeUndefined();
  });
});

describe('overlaps', () => {
  const at = (from: string, to: string) => ({
    startsAt: new Date(`2030-01-12T${from}:00Z`),
    endsAt: new Date(`2030-01-12T${to}:00Z`),
  });

  it('detecta una superposición parcial', () => {
    expect(overlaps(at('18:00', '19:00'), at('18:30', '20:00'))).toBe(true);
  });

  it('acepta turnos consecutivos', () => {
    expect(overlaps(at('18:00', '19:00'), at('19:00', '20:00'))).toBe(false);
    expect(overlaps(at('19:00', '20:00'), at('18:00', '19:00'))).toBe(false);
  });
});
