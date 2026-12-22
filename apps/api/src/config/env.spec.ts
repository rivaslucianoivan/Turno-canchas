import { describe, expect, it } from 'vitest';
import { validateEnv } from './env.js';

const valid = {
  DATABASE_URL: 'postgres://user:pass@db:5432/app?sslmode=disable',
  JWT_SECRET: 'x'.repeat(32),
  PRICING_URL: 'http://pricing:8000',
};

describe('validateEnv', () => {
  it('acepta una configuración completa', () => {
    expect(validateEnv({ ...valid, PORT: '4000' }).PORT).toBe(4000);
    expect(validateEnv(valid).PORT).toBe(3000);
  });

  it.each(['DATABASE_URL', 'JWT_SECRET', 'PRICING_URL'])('exige %s', (name) => {
    expect(() => validateEnv({ ...valid, [name]: undefined })).toThrow(name);
  });

  it('rechaza una clave corta sin mostrarla en el error', () => {
    const attempt = () => validateEnv({ ...valid, JWT_SECRET: 'clave-corta' });

    expect(attempt).toThrow('JWT_SECRET');
    expect(attempt).not.toThrow('clave-corta');
  });
});
