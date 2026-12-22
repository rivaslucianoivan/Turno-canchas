import { describe, expect, it } from 'vitest';
import { safeRedirect } from './safe-redirect';

describe('safeRedirect', () => {
  it('conserva una ruta propia con sus parámetros', () => {
    expect(safeRedirect('/reservar?cancha=1&inicio=2030-01-12T23:00:00.000Z')).toBe(
      '/reservar?cancha=1&inicio=2030-01-12T23:00:00.000Z',
    );
  });

  it.each([
    'https://sitio-falso.com',
    '//sitio-falso.com',
    '/\\sitio-falso.com',
    '/\t/sitio-falso.com',
    '/.//sitio-falso.com',
    'javascript:alert(1)',
    '',
    null,
    undefined,
  ])('descarta %j', (value) => {
    expect(safeRedirect(value)).toBe('/');
  });
});
