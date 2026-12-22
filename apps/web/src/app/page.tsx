import Link from 'next/link';
import { CourtPanel } from '@/components/court-panel';
import { DayPicker, homePath } from '@/components/day-picker';
import { api } from '@/lib/api';
import { BOOKING_DAYS, daysFrom, venueDateOf } from '@/lib/dates';
import { SPORT_NAMES } from '@/lib/format';
import type { Sport } from '@/lib/types';
import styles from './page.module.css';

const SPORTS = Object.keys(SPORT_NAMES) as Sport[];

type SearchParams = Promise<{ fecha?: string; deporte?: string }>;

export default async function HomePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const days = daysFrom(venueDateOf(new Date()), BOOKING_DAYS);
  // Una fecha ausente, inválida o fuera de rango se reemplaza por hoy.
  const date = days.find((day) => day === params.fecha) ?? days[0];
  const sport = SPORTS.find((option) => option === params.deporte);

  const courts = (await api.courts()).filter((court) => !sport || court.sport === sport);
  const slotsByCourt = await Promise.all(courts.map((court) => api.availability(court.id, date)));

  return (
    <div className={styles.page}>
      <h1>Elegí tu turno</h1>
      <DayPicker days={days} selected={date} sport={sport} />
      <nav className={styles.sports} aria-label="Deporte">
        <Link href={homePath(date)} aria-current={sport ? undefined : 'true'} scroll={false}>
          Todas
        </Link>
        {SPORTS.map((option) => (
          <Link
            key={option}
            href={homePath(date, option)}
            aria-current={option === sport ? 'true' : undefined}
            scroll={false}
          >
            {SPORT_NAMES[option]}
          </Link>
        ))}
      </nav>
      {courts.length === 0 && <p>Todavía no hay canchas para mostrar.</p>}
      {courts.map((court, index) => (
        <CourtPanel key={court.id} court={court} slots={slotsByCourt[index]} />
      ))}
    </div>
  );
}
