import Link from 'next/link';
import { dayParts } from '@/lib/format';
import type { Sport } from '@/lib/types';
import styles from './day-picker.module.css';

export function homePath(date: string, sport?: Sport): string {
  return `/?${new URLSearchParams({ fecha: date, ...(sport && { deporte: sport }) })}`;
}

export function DayPicker({
  days,
  selected,
  sport,
}: {
  days: string[];
  selected: string;
  sport?: Sport;
}) {
  return (
    <nav aria-label="Día">
      <ul className={styles.days}>
        {days.map((date) => {
          const { weekday, day, month } = dayParts(date);
          return (
            <li key={date}>
              <Link
                href={homePath(date, sport)}
                className={styles.day}
                aria-current={date === selected ? 'date' : undefined}
                scroll={false}
              >
                <span>{weekday}</span>
                <strong>{day}</strong>
                <span>{month}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
