/** Fechas en hora de la cancha, sin importar dónde corra el servidor. */

export const VENUE_TIMEZONE = 'America/Argentina/Buenos_Aires';
export const BOOKING_DAYS = 14;

// El formato de Canadá en inglés es justo AAAA-MM-DD.
const isoDate = new Intl.DateTimeFormat('en-CA', { timeZone: VENUE_TIMEZONE });

/** Día AAAA-MM-DD que corresponde a un instante. */
export function venueDateOf(instant: Date): string {
  return isoDate.format(instant);
}

/** Lista de días consecutivos a partir de una fecha AAAA-MM-DD. */
export function daysFrom(date: string, count: number): string[] {
  const start = Date.parse(`${date}T00:00:00Z`);
  return Array.from({ length: count }, (_, index) =>
    new Date(start + index * 86_400_000).toISOString().slice(0, 10),
  );
}

export function isIsoDate(value: string | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  // JavaScript convierte "30 de febrero" en marzo: se compara para detectarlo.
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
}
