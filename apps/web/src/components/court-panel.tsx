import Link from 'next/link';
import { formatPrice, formatTime, SPORT_NAMES } from '@/lib/format';
import type { Court, Slot } from '@/lib/types';
import { CourtLines } from './court-lines';
import styles from './court-panel.module.css';

export function CourtPanel({ court, slots }: { court: Court; slots: Slot[] }) {
  return (
    <section className={styles.panel} aria-labelledby={court.id}>
      <header className={styles.header} data-sport={court.sport}>
        <div>
          <h2 id={court.id}>{court.name}</h2>
          <p>
            {SPORT_NAMES[court.sport]}, {court.slotMinutes} minutos
          </p>
        </div>
        <CourtLines sport={court.sport} />
      </header>
      {slots.length === 0 ? (
        <p className={styles.empty}>No quedan turnos para este día. Probá con otra fecha.</p>
      ) : (
        <ul className={styles.slots}>
          {slots.map((slot) => (
            <li key={slot.startsAt}>
              <SlotTile courtId={court.id} slot={slot} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function SlotTile({ courtId, slot }: { courtId: string; slot: Slot }) {
  const time = <strong>{formatTime(slot.startsAt)}</strong>;
  if (!slot.isAvailable) {
    return (
      <div className={styles.taken}>
        {time}
        <span>Ocupado</span>
      </div>
    );
  }
  const query = new URLSearchParams({ cancha: courtId, inicio: slot.startsAt });
  return (
    <Link href={`/reservar?${query}`} className={styles.free} prefetch={false}>
      {time}
      <span>{formatPrice(slot.price)}</span>
    </Link>
  );
}
