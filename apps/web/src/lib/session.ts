import 'server-only';
import { notFound, redirect } from 'next/navigation';
import { cache } from 'react';
import { api, ApiError } from './api';
import { readSessionToken } from './session-cookie';
import type { User } from './types';

/** Usuario con sesión iniciada, o null. cache() evita repetir la consulta en una misma página. */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  if (!(await readSessionToken())) return null;
  try {
    return await api.me();
  } catch (error) {
    // Sesión vencida: es lo mismo que no haber ingresado.
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
});

export function loginPath(returnTo: string): string {
  return `/ingresar?next=${encodeURIComponent(returnTo)}`;
}

/** Para páginas privadas: si no hay sesión, manda a ingresar y después vuelve. */
export async function requireUser(returnTo: string): Promise<User> {
  return (await getCurrentUser()) ?? redirect(loginPath(returnTo));
}

/**
 * Para páginas del administrador. Es una comodidad de la web:
 * el permiso de verdad lo controla la API en cada pedido.
 */
export async function requireAdmin(returnTo: string): Promise<User> {
  const user = await requireUser(returnTo);
  if (user.role !== 'admin') notFound();
  return user;
}
