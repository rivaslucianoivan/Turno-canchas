import { JwtService } from '@nestjs/jwt';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PASSWORD, TestApp } from './support/test-app.js';

const ana = { email: 'ana@example.com', fullName: 'Ana Pérez', password: PASSWORD };

describe('Usuarios y sesión', () => {
  let app: TestApp;

  beforeAll(async () => {
    app = await TestApp.start();
  });
  beforeEach(() => app.reset());
  afterAll(() => app.stop());

  it('registra a un cliente sin exponer su contraseña', async () => {
    const response = await app.http('post', '/v1/auth/register').send(ana).expect(201);

    expect(response.body).toEqual({
      accessToken: expect.any(String),
      user: {
        id: expect.any(String),
        email: 'ana@example.com',
        fullName: 'Ana Pérez',
        role: 'customer',
      },
    });
    const [row] = await app.db.query<{ password_hash: string }[]>(
      'SELECT password_hash FROM users',
    );
    expect(row.password_hash).toMatch(/^\$argon2id\$/);
  });

  it('no permite dos cuentas con el mismo email', async () => {
    await app.customer('ana@example.com');

    await app
      .http('post', '/v1/auth/register')
      .send({ ...ana, email: 'ANA@example.com' })
      .expect(409);
  });

  it('no permite registrarse como administrador', async () => {
    await app
      .http('post', '/v1/auth/register')
      .send({ ...ana, role: 'admin' })
      .expect(400);
  });

  it.each([
    ['email inválido', { email: 'ana' }],
    ['contraseña corta', { password: '1234567' }],
    ['nombre en blanco', { fullName: '   ' }],
  ])('rechaza un registro con %s', async (_case, change) => {
    await app
      .http('post', '/v1/auth/register')
      .send({ ...ana, ...change })
      .expect(400);
  });

  it('inicia sesión y reconoce al usuario', async () => {
    const { userId } = await app.customer();

    const login = await app
      .http('post', '/v1/auth/login')
      .send({ email: 'Ana@Example.com', password: PASSWORD })
      .expect(200);
    const { accessToken } = login.body as { accessToken: string };

    const me = await app.http('get', '/v1/auth/me', { token: accessToken, userId }).expect(200);
    expect(me.body).toMatchObject({ id: userId, role: 'customer' });
  });

  it('responde igual si falla el email o la contraseña', async () => {
    await app.customer();
    const login = (email: string, password: string) =>
      app.http('post', '/v1/auth/login').send({ email, password }).expect(401);

    const wrongPassword = await login('ana@example.com', 'otra-clave-cualquiera');
    const unknownEmail = await login('nadie@example.com', PASSWORD);

    expect(wrongPassword.body).toEqual(unknownEmail.body);
  });

  it('rechaza pedidos sin token o con un token firmado por otro', async () => {
    const { userId } = await app.customer();
    const forged = await new JwtService({ secret: 'otra-clave-de-32-caracteres-o-mas' }).signAsync({
      sub: userId,
      role: 'admin',
    });

    await app.http('get', '/v1/auth/me').expect(401);
    await app.http('get', '/v1/auth/me', { token: forged, userId }).expect(401);
  });
});
