import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { AppModule } from '../../src/app.module.js';
import type { SessionResponse } from '../../src/auth/dto/auth.dto.js';
import type { Court } from '../../src/courts/court.entity.js';
import { PricingClient } from '../../src/pricing/pricing.client.js';
import { configureApp } from '../../src/setup.js';

export const PASSWORD = 'una-clave-de-prueba';

export const COURT = {
  name: 'Fútbol 5 - Prueba',
  sport: 'football',
  basePrice: '40000.00',
  opensAt: '10:00',
  closesAt: '24:00',
  slotMinutes: 60,
};

export interface Session {
  token: string;
  userId: string;
}

/** La aplicación completa, conectada a una base de pruebas y al servicio de precios real. */
export class TestApp {
  private constructor(
    private readonly app: INestApplication<App>,
    readonly db: DataSource,
  ) {}

  static async start(pricing?: PricingClient): Promise<TestApp> {
    const builder = Test.createTestingModule({ imports: [AppModule] });
    if (pricing) builder.overrideProvider(PricingClient).useValue(pricing);
    const app = (await builder.compile()).createNestApplication<INestApplication<App>>();
    configureApp(app);
    await app.init();
    return new TestApp(app, app.get(DataSource));
  }

  async reset(): Promise<void> {
    const [{ name }] = await this.db.query<{ name: string }[]>('SELECT current_database() AS name');
    // Seguro contra accidentes: nunca vaciar una base que no sea la de pruebas.
    if (!name.endsWith('_test')) throw new Error(`"${name}" no es una base de pruebas`);
    await this.db.query('TRUNCATE bookings, courts, users');
  }

  stop(): Promise<void> {
    return this.app.close();
  }

  http(method: 'get' | 'post' | 'patch', path: string, session?: Session): request.Test {
    const call = request(this.app.getHttpServer())[method](path);
    return session ? call.set('Authorization', `Bearer ${session.token}`) : call;
  }

  async customer(email = 'ana@example.com'): Promise<Session> {
    const response = await this.http('post', '/v1/auth/register')
      .send({ email, fullName: 'Ana Pérez', password: PASSWORD })
      .expect(201);
    const { accessToken, user } = response.body as SessionResponse;
    return { token: accessToken, userId: user.id };
  }

  async admin(): Promise<Session> {
    const email = 'admin@example.com';
    const { userId } = await this.customer(email);
    await this.db.query(`UPDATE users SET role = 'admin' WHERE id = $1`, [userId]);
    // El rol viaja en el token, así que hay que volver a entrar para recibirlo.
    const response = await this.http('post', '/v1/auth/login').send({ email, password: PASSWORD });
    return { token: (response.body as SessionResponse).accessToken, userId };
  }

  async court(admin: Session, overrides: Partial<typeof COURT> = {}): Promise<Court> {
    const response = await this.http('post', '/v1/courts', admin)
      .send({ ...COURT, ...overrides })
      .expect(201);
    return response.body as Court;
  }
}
