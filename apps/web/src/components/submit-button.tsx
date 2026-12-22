'use client';

import { useFormStatus } from 'react-dom';

/** Botón que se bloquea mientras se envía el formulario, para evitar envíos dobles. */
export function SubmitButton({
  children,
  pendingText,
  className = 'button',
}: {
  children: React.ReactNode;
  pendingText: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending}>
      {pending ? pendingText : children}
    </button>
  );
}
