import 'server-only';
import { redirect } from 'next/navigation';
import { ApiError } from './api';
import { loginPath } from './session';

/** Texto para mostrar en el formulario. Un error que no es de la API sigue su curso. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  throw error;
}

/** Igual, pero si la sesión venció manda a ingresar y después vuelve. */
export function errorMessageOrLogin(error: unknown, returnTo: string): string {
  if (error instanceof ApiError && error.status === 401) redirect(loginPath(returnTo));
  return errorMessage(error);
}
