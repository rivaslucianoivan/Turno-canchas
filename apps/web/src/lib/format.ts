import { VENUE_TIMEZONE } from './dates';
import type { Sport } from './types';

const price = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  trailingZeroDisplay: 'stripIfInteger',
});
const time = new Intl.DateTimeFormat('es-AR', {
  timeZone: VENUE_TIMEZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const longDate = new Intl.DateTimeFormat('es-AR', {
  timeZone: VENUE_TIMEZONE,
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});
const weekday = new Intl.DateTimeFormat('es-AR', { timeZone: 'UTC', weekday: 'short' });
const month = new Intl.DateTimeFormat('es-AR', { timeZone: 'UTC', month: 'short' });

export const SPORT_NAMES: Record<Sport, string> = { football: 'Fútbol', padel: 'Pádel' };

export function formatPrice(amount: string): string {
  return price.format(Number(amount));
}

export function formatTime(instant: string): string {
  return time.format(new Date(instant));
}

export function formatTimeRange(startsAt: string, endsAt: string): string {
  return `${formatTime(startsAt)} a ${formatTime(endsAt)}`;
}

/** Por ejemplo: "sábado, 12 de enero". */
export function formatLongDate(instant: string): string {
  return longDate.format(new Date(instant));
}

/** Partes de una fecha AAAA-MM-DD, para el selector de días. */
export function dayParts(date: string): { weekday: string; day: number; month: string } {
  const value = new Date(`${date}T00:00:00Z`);
  return {
    weekday: weekday.format(value).replace('.', ''),
    day: value.getUTCDate(),
    month: month.format(value).replace('.', ''),
  };
}
