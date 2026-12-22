import { startOfVenueDay, venueDateOf } from '../common/venue-time.js';
import type { Court } from '../courts/court.entity.js';

export interface Slot {
  startsAt: Date;
  endsAt: Date;
}

type Schedule = Pick<Court, 'opensAt' | 'closesAt' | 'slotMinutes'>;

/** Arma los turnos de una cancha para un día. Descarta el último si no entra completo. */
export function buildSlots(court: Schedule, date: string): Slot[] {
  const midnight = startOfVenueDay(date);
  const closing = toMinutes(court.closesAt);
  const slots: Slot[] = [];
  let start = toMinutes(court.opensAt);
  while (start + court.slotMinutes <= closing) {
    const end = start + court.slotMinutes;
    slots.push({
      startsAt: midnight.plus({ minutes: start }).toJSDate(),
      endsAt: midnight.plus({ minutes: end }).toJSDate(),
    });
    start = end;
  }
  return slots;
}

/** Busca el turno que empieza exactamente en ese instante. */
export function findSlot(court: Schedule, startsAt: Date): Slot | undefined {
  return buildSlots(court, venueDateOf(startsAt)).find(
    (slot) => slot.startsAt.getTime() === startsAt.getTime(),
  );
}

export function overlaps(a: Slot, b: Slot): boolean {
  return a.startsAt < b.endsAt && b.startsAt < a.endsAt;
}

function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}
