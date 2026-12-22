import { DateTime } from 'luxon';

export const VENUE_TIMEZONE = 'America/Argentina/Buenos_Aires';

/** Medianoche, en hora de la cancha, de una fecha AAAA-MM-DD. */
export function startOfVenueDay(date: string): DateTime {
  return DateTime.fromISO(date, { zone: VENUE_TIMEZONE });
}

/** Fecha AAAA-MM-DD que corresponde a un instante, en hora de la cancha. */
export function venueDateOf(instant: Date): string {
  return DateTime.fromJSDate(instant, { zone: VENUE_TIMEZONE }).toFormat('yyyy-MM-dd');
}
