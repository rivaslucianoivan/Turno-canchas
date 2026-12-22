'use server';

import { redirect } from 'next/navigation';
import { errorMessage } from '@/lib/action-error';
import { api } from '@/lib/api';
import { readText, type FormState } from '@/lib/form-state';
import { safeRedirect } from '@/lib/safe-redirect';
import { deleteSessionToken, saveSessionToken } from '@/lib/session-cookie';

/** La contraseña no se recorta: los espacios pueden ser parte de ella. */
function readPassword(formData: FormData): string {
  const value = formData.get('password');
  return typeof value === 'string' ? value : '';
}

export async function login(_state: FormState, formData: FormData): Promise<FormState> {
  const email = readText(formData, 'email');
  try {
    const session = await api.login({ email, password: readPassword(formData) });
    await saveSessionToken(session.accessToken);
  } catch (error) {
    return { error: errorMessage(error), values: { email } };
  }
  redirect(safeRedirect(formData.get('next')));
}

export async function register(_state: FormState, formData: FormData): Promise<FormState> {
  const email = readText(formData, 'email');
  const fullName = readText(formData, 'fullName');
  try {
    const session = await api.register({ email, fullName, password: readPassword(formData) });
    await saveSessionToken(session.accessToken);
  } catch (error) {
    return { error: errorMessage(error), values: { email, fullName } };
  }
  redirect(safeRedirect(formData.get('next')));
}

export async function logout(): Promise<void> {
  await deleteSessionToken();
  redirect('/');
}
