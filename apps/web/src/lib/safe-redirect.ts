const BASE = 'http://interno.invalid';

/**
 * Devuelve una ruta de esta web, o "/" si el valor apunta a otro lado.
 * Evita que un enlace como /ingresar?next=https://sitio-falso.com lleve al usuario afuera.
 */
export function safeRedirect(value: unknown): string {
  if (typeof value !== 'string' || !value.startsWith('/') || !URL.canParse(value, BASE)) return '/';
  const url = new URL(value, BASE);
  // El navegador interpreta "//algo" como otro sitio.
  if (url.origin !== BASE || url.pathname.startsWith('//')) return '/';
  return url.pathname + url.search;
}
