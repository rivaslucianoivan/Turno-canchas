'use client';

import { useActionState } from 'react';
import { createBooking } from '@/actions/bookings';
import { SubmitButton } from './submit-button';

export function ConfirmBooking({ courtId, startsAt }: { courtId: string; startsAt: string }) {
  const [state, action] = useActionState(createBooking, {});
  return (
    <form action={action}>
      <input type="hidden" name="courtId" value={courtId} />
      <input type="hidden" name="startsAt" value={startsAt} />
      {state.error && (
        <p className="notice error" role="alert">
          {state.error}
        </p>
      )}
      <SubmitButton pendingText="Reservando…">Confirmar reserva</SubmitButton>
    </form>
  );
}
