import type { Metadata } from 'next';
import { CancelBooking } from '@/components/cancel-booking';
import { Field } from '@/components/field';
import { api } from '@/lib/api';
import { isIsoDate, venueDateOf } from '@/lib/dates';
import { formatPrice, formatTimeRange } from '@/lib/format';
import { requireAdmin } from '@/lib/session';
import styles from './page.module.css';

export const metadata: Metadata = { title: 'Agenda' };

type SearchParams = Promise<{ fecha?: string }>;

export default async function AgendaPage({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin('/admin');
  const { fecha } = await searchParams;
  const now = new Date();
  const date = isIsoDate(fecha) ? fecha : venueDateOf(now);
  const bookings = await api.bookingsByDate(date);

  return (
    <div className={styles.page}>
      <h1>Agenda</h1>
      <form className={styles.filter}>
        <Field label="Día" type="date" name="fecha" defaultValue={date} key={date} required />
        <button type="submit" className="button secondary">
          Ver día
        </button>
      </form>
      {bookings.length === 0 ? (
        <p>No hay reservas para este día.</p>
      ) : (
        <div className={styles.scroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Horario</th>
                <th scope="col">Cancha</th>
                <th scope="col">Cliente</th>
                <th scope="col">Precio</th>
                <th scope="col">Estado</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((booking) => (
                <tr key={booking.id} data-status={booking.status}>
                  <td className={styles.time}>
                    {formatTimeRange(booking.startsAt, booking.endsAt)}
                  </td>
                  <td>{booking.court.name}</td>
                  <td>
                    {booking.customer.fullName}
                    <br />
                    <a href={`mailto:${booking.customer.email}`}>{booking.customer.email}</a>
                  </td>
                  <td>{formatPrice(booking.totalPrice)}</td>
                  <td>
                    {booking.status === 'cancelled' ? (
                      'Cancelada'
                    ) : new Date(booking.startsAt) > now ? (
                      <CancelBooking
                        id={booking.id}
                        description={`el turno de ${booking.customer.fullName}`}
                      />
                    ) : (
                      'Confirmada'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
