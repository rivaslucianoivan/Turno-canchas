import 'server-only';
import { cookies } from 'next/headers';

const NAME = 'session';
const ONE_HOUR = 60 * 60; // Igual que la duración del token en la API.

export async function readSessionToken(): Promise<string | undefined> {
  return (await cookies()).get(NAME)?.value;
}

export async function saveSessionToken(token: string): Promise<void> {
  (await cookies()).set(NAME, token, {
    // httpOnly: el JavaScript de la página no puede leerla, ni siquiera uno malicioso.
    httpOnly: true,
    // lax: otros sitios no pueden enviar formularios usando esta sesión.
    sameSite: 'lax',
    // secure: solo viaja por HTTPS. En tu PC se desactiva porque se usa HTTP.
    secure: process.env.COOKIE_SECURE !== 'false',
    path: '/',
    maxAge: ONE_HOUR,
  });
}

export async function deleteSessionToken(): Promise<void> {
  (await cookies()).delete(NAME);
}
