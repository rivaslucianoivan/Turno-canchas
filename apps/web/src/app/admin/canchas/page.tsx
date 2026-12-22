import type { Metadata } from 'next';
import { CourtForm } from '@/components/court-form';
import { api } from '@/lib/api';
import { formatPrice } from '@/lib/format';
import { requireAdmin } from '@/lib/session';
import styles from './page.module.css';

export const metadata: Metadata = { title: 'Canchas' };

export default async function CourtsPage() {
  await requireAdmin('/admin/canchas');
  const courts = await api.allCourts();

  return (
    <div className={styles.page}>
      <h1>Canchas</h1>
      <p>Un cambio de precio vale para las reservas nuevas. Las ya hechas conservan el suyo.</p>
      <div className={styles.list}>
        {courts.map((court) => (
          <details key={court.id} className={styles.court}>
            <summary>
              <span className={styles.name}>{court.name}</span>
              <span>
                {formatPrice(court.basePrice)}, de {court.opensAt} a {court.closesAt}
                {!court.isActive && ' (desactivada)'}
              </span>
            </summary>
            <CourtForm court={court} />
          </details>
        ))}
      </div>
      <section className={styles.new}>
        <h2>Agregar una cancha</h2>
        <CourtForm />
      </section>
    </div>
  );
}
