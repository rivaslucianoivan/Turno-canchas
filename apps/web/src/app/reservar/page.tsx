import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ConfirmBooking } from '@/components/confirm-booking';
import { homePath } from '@/components/day-picker';
import { api } from '@/lib/api';
import { venueDateOf } from '@/lib/dates';
import { formatLongDate, formatPrice, formatTimeRange } from '@/lib/format';
import { requireUser } from '@/lib/session';
import styles from './page.module.css';

export const metadata: Metadata = { title: 'Confirmar reserva' };

type SearchParams = Promise<{ cancha?: string; inicio?: string }>;

export default async function BookPage({ searchParams }: { searchParams: SearchParams }) {
  const { cancha = '', inicio = '' } = await searchParams;
  const startsAt = new Date(inicio);
  if (Number.isNaN(startsAt.getTime())) notFound();
  await requireUser(`/reservar?${new URLSearchParams({ cancha, inicio })}`);

  const court = (await api.courts()).find(({ id }) => id === cancha);
  if (!court) notFound();
  const date = venueDateOf(startsAt);
  const slots = await api.availability(court.id, date);
  const slot = slots.find((option) => option.startsAt === startsAt.toISOString());
  const otherSlots = homePath(date);

  if (!slot?.isAvailable) {
    return (
      <div className={styles.page}>
        <h1>Ese turno ya no está disponible</h1>
        <p>Alguien lo reservó o el horario ya pasó.</p>
        <Link href={otherSlots} className="button">
          Ver otros turnos
        </Link>
      </div>
    );
  }
  return (
    <div className={styles.page}>
      <h1>Confirmá tu reserva</h1>
      <dl className={styles.summary}>
        <dt>Cancha</dt>
        <dd>{court.name}</dd>
        <dt>Día</dt>
        <dd>{formatLongDate(slot.startsAt)}</dd>
        <dt>Horario</dt>
        <dd>{formatTimeRange(slot.startsAt, slot.endsAt)}</dd>
        <dt>Precio</dt>
        <dd className={styles.price}>{formatPrice(slot.price)}</dd>
      </dl>
      <ConfirmBooking courtId={court.id} startsAt={slot.startsAt} />
      <Link href={otherSlots}>Elegir otro turno</Link>
    </div>
  );
}
