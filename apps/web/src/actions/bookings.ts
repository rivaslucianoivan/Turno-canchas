'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { errorMessageOrLogin } from '@/lib/action-error';
import { api } from '@/lib/api';
import { readText, type FormState } from '@/lib/form-state';

export async function createBooking(_state: FormState, formData: FormData): Promise<FormState> {
  const courtId = readText(formData, 'courtId');
  const startsAt = readText(formData, 'startsAt');
  try {
    await api.book(courtId, startsAt);
  } catch (error) {
    const returnTo = `/reservar?${new URLSearchParams({ cancha: courtId, inicio: startsAt })}`;
    return { error: errorMessageOrLogin(error, returnTo) };
  }
  redirect('/mis-reservas?reservado=1');
}

export async function cancelBooking(_state: FormState, formData: FormData): Promise<FormState> {
  try {
    await api.cancelBooking(readText(formData, 'id'));
  } catch (error) {
    return { error: errorMessageOrLogin(error, '/mis-reservas') };
  }
  // Vuelve a pedir los datos de la página para mostrar la reserva cancelada.
  revalidatePath('/', 'layout');
  return {};
}
