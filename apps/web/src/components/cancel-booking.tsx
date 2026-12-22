'use client';

import { useActionState, useState } from 'react';
import { cancelBooking } from '@/actions/bookings';
import styles from './cancel-booking.module.css';
import { SubmitButton } from './submit-button';

/** Cancelar libera el turno para otros, así que se pide confirmación. */
export function CancelBooking({ id, description }: { id: string; description: string }) {
  const [isAsking, setIsAsking] = useState(false);
  const [state, action] = useActionState(cancelBooking, {});

  if (!isAsking) {
    return (
      <button type="button" className="button secondary" onClick={() => setIsAsking(true)}>
        Cancelar<span className="visually-hidden"> {description}</span>
      </button>
    );
  }
  return (
    <form action={action} className={styles.confirm}>
      <input type="hidden" name="id" value={id} />
      {state.error ? (
        <p className="notice error" role="alert">
          {state.error}
        </p>
      ) : (
        <p>¿Cancelar este turno?</p>
      )}
      <SubmitButton pendingText="Cancelando…" className="button danger">
        Sí, cancelar
      </SubmitButton>
      <button type="button" className="button secondary" onClick={() => setIsAsking(false)}>
        Volver
      </button>
    </form>
  );
}
