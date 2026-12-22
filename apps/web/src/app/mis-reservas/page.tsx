import type { Metadata } from 'next';
import Link from 'next/link';
import { CancelBooking } from '@/components/cancel-booking';
import { api } from '@/lib/api';
import { formatLongDate, formatPrice, formatTimeRange } from '@/lib/format';
import { requireUser } from '@/lib/session';
import type { Booking } from '@/lib/types';
import styles from './page.module.css';

export const metadata: Metadata = { title: 'Mis reservas' };

type SearchParams = Promise<{ reservado?: string }>;

export default async function MyBookingsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireUser('/mis-reservas');
  const { reservado } = await searchParams;
  const bookings = await api.myBookings();

  const now = new Date();
  const isUpcoming = (booking: Booking) =>
    booking.status === 'confirmed' && new Date(booking.startsAt) > now;
  // La API las ordena de la más lejana a la más antigua; acá importa la más próxima.
  const upcoming = bookings.filter(isUpcoming).reverse();
  const others = bookings.filter((booking) => !isUpcoming(booking));

  return (
    <div className={styles.page}>
      <h1>Mis reservas</h1>
      {reservado && upcoming.length > 0 && (
        <output className="notice">¡Listo! Tu turno quedó reservado.</output>
      )}
      {upcoming.length === 0 ? (
        <div className={styles.empty}>
          <p>No tenés turnos próximos.</p>
          <Link href="/" className="button">
            Ver turnos libres
          </Link>
        </div>
      ) : (
        <ul className={styles.list}>
          {upcoming.map((booking) => (
            <BookingItem key={booking.id} booking={booking}>
              <CancelBooking
                id={booking.id}
                description={`${booking.court.name}, ${formatLongDate(booking.startsAt)}`}
              />
            </BookingItem>
          ))}
        </ul>
      )}
      {others.length > 0 && (
        <section className={styles.past}>
          <h2>Anteriores y canceladas</h2>
          <ul className={styles.list}>
            {others.map((booking) => (
              <BookingItem key={booking.id} booking={booking}>
                <span>{booking.status === 'cancelled' ? 'Cancelada' : 'Finalizada'}</span>
              </BookingItem>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function BookingItem({ booking, children }: { booking: Booking; children: React.ReactNode }) {
  return (
    <li className={styles.item} data-sport={booking.court.sport}>
      <div>
        <h3 className={styles.when}>
          {formatLongDate(booking.startsAt)}, {formatTimeRange(booking.startsAt, booking.endsAt)}
        </h3>
        <p>
          {booking.court.name}, {formatPrice(booking.totalPrice)}
        </p>
      </div>
      {children}
    </li>
  );
}
