import 'server-only';
import { readSessionToken } from './session-cookie';
import type { AdminBooking, Booking, Court, Session, Slot, User } from './types';

const TIMEOUT_MS = 8000;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Único lugar que habla con la API. Corre en el servidor: el navegador nunca ve el token. */
async function call<T>(method: 'GET' | 'POST' | 'PATCH', path: string, body?: object): Promise<T> {
  const token = await readSessionToken();
  const headers = new Headers();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (body) headers.set('Content-Type', 'application/json');

  let response: Response;
  try {
    response = await fetch(`${process.env.API_URL}${path}`, {
      method,
      headers,
      ...(body && { body: JSON.stringify(body) }),
      // Los turnos cambian todo el tiempo: siempre se piden datos nuevos.
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    console.error(`La API no respondió en ${path}:`, error);
    throw new ApiError(503, 'No pudimos conectarnos. Probá de nuevo en unos minutos.');
  }
  if (!response.ok) throw new ApiError(response.status, await readErrorMessage(response));
  return (await response.json()) as T;
}

async function readErrorMessage(response: Response): Promise<string> {
  const body = (await response.json().catch(() => null)) as { message?: unknown } | null;
  if (response.status < 500 || response.status === 503) {
    if (typeof body?.message === 'string') return body.message;
    // Una lista son detalles técnicos de validación, no un texto para el usuario.
    if (Array.isArray(body?.message)) return 'Hay datos que no son válidos. Revisalos.';
  }
  return 'Algo falló de nuestro lado. Probá de nuevo en unos minutos.';
}

export type CourtData = Omit<Court, 'id' | 'isActive'>;

export const api = {
  register: (data: { email: string; fullName: string; password: string }) =>
    call<Session>('POST', '/v1/auth/register', data),
  login: (data: { email: string; password: string }) =>
    call<Session>('POST', '/v1/auth/login', data),
  me: () => call<User>('GET', '/v1/auth/me'),

  courts: () => call<Court[]>('GET', '/v1/courts'),
  allCourts: () => call<Court[]>('GET', '/v1/courts/all'),
  createCourt: (data: CourtData) => call<Court>('POST', '/v1/courts', data),
  updateCourt: (id: string, data: Partial<CourtData> & { isActive?: boolean }) =>
    call<Court>('PATCH', `/v1/courts/${encodeURIComponent(id)}`, data),
  availability: (courtId: string, date: string) =>
    call<Slot[]>('GET', `/v1/courts/${encodeURIComponent(courtId)}/availability?date=${date}`),

  book: (courtId: string, startsAt: string) =>
    call<Booking>('POST', '/v1/bookings', { courtId, startsAt }),
  cancelBooking: (id: string) =>
    call<Booking>('POST', `/v1/bookings/${encodeURIComponent(id)}/cancel`),
  myBookings: () => call<Booking[]>('GET', '/v1/bookings/mine'),
  bookingsByDate: (date: string) => call<AdminBooking[]>('GET', `/v1/bookings?date=${date}`),
};
