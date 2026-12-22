import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { BookingResponse, SlotResponse } from '../src/bookings/dto/booking.dto.js';
import type { Env } from '../src/config/env.js';
import type { Court } from '../src/courts/court.entity.js';
import { PricingClient } from '../src/pricing/pricing.client.js';
import { TestApp, type Session } from './support/test-app.js';

// Sábado a las 20 con mucha anticipación: 40000 + 25 % + 15 % - 10 % = 52000.
const SATURDAY_20H = '2030-01-12T20:00:00-03:00';

describe('Reservas', () => {
  let app: TestApp;
  let admin: Session;
  let ana: Session;
  let court: Court;

  beforeAll(async () => {
    app = await TestApp.start();
  });
  beforeEach(async () => {
    await app.reset();
    admin = await app.admin();
    ana = await app.customer('ana@example.com');
    court = await app.court(admin);
  });
  afterAll(() => app.stop());

  const book = (session: Session, startsAt = SATURDAY_20H) =>
    app.http('post', '/v1/bookings', session).send({ courtId: court.id, startsAt });

  const availability = async (date: string): Promise<SlotResponse[]> =>
    (await app.http('get', `/v1/courts/${court.id}/availability?date=${date}`).expect(200))
      .body as SlotResponse[];

  const countBookings = async (): Promise<number> => {
    const [{ count }] = await app.db.query<{ count: number }[]>(
      'SELECT count(*)::int AS count FROM bookings',
    );
    return count;
  };

  it('reserva un turno con el precio calculado por el servicio de precios', async () => {
    const response = await book(ana).expect(201);

    expect(response.body).toEqual({
      id: expect.any(String),
      court: { id: court.id, name: court.name, sport: 'football' },
      startsAt: '2030-01-12T23:00:00.000Z',
      endsAt: '2030-01-13T00:00:00.000Z',
      totalPrice: '52000.00',
      status: 'confirmed',
      cancelledAt: null,
    });
  });

  it('de 10 pedidos simultáneos por el mismo turno, acepta uno solo', async () => {
    const responses = await Promise.all(Array.from({ length: 10 }, () => book(ana)));

    const statuses = responses.map((response) => response.status).sort((a, b) => a - b);
    expect(statuses).toEqual([201, ...Array<number>(9).fill(409)]);
    expect(await countBookings()).toBe(1);
  });

  it('muestra el día completo con precios y turnos ocupados', async () => {
    await book(ana).expect(201);

    const slots = await availability('2030-01-12');

    expect(slots).toHaveLength(14);
    expect(slots.filter((slot) => !slot.isAvailable)).toEqual([
      {
        startsAt: '2030-01-12T23:00:00.000Z',
        endsAt: '2030-01-13T00:00:00.000Z',
        isAvailable: false,
        price: '52000.00',
      },
    ]);
    // Primer turno, a las 10: sin recargo de horario pico. 40000 + 15 % - 10 % = 42000.
    expect(slots[0].price).toBe('42000.00');
  });

  it('un día pasado no tiene turnos para ofrecer', async () => {
    expect(await availability('2020-01-11')).toEqual([]);
  });

  it.each([
    ['un horario a mitad de turno', '2030-01-12T20:30:00-03:00'],
    ['un horario con la cancha cerrada', '2030-01-12T08:00:00-03:00'],
    ['un turno pasado', '2020-01-11T20:00:00-03:00'],
    ['una fecha sin zona horaria', '2030-01-12T20:00:00'],
    ['una fecha que no existe', '2030-02-30T20:00:00-03:00'],
  ])('no permite reservar %s', async (_case, startsAt) => {
    await book(ana, startsAt).expect(400);
  });

  it('exige iniciar sesión para reservar', async () => {
    await app
      .http('post', '/v1/bookings')
      .send({ courtId: court.id, startsAt: SATURDAY_20H })
      .expect(401);
  });

  it('al cancelar, el turno vuelve a estar disponible', async () => {
    const { id } = (await book(ana)).body as BookingResponse;

    const response = await app.http('post', `/v1/bookings/${id}/cancel`, ana).expect(200);

    expect(response.body).toMatchObject({ status: 'cancelled', cancelledAt: expect.any(String) });
    await app.http('post', `/v1/bookings/${id}/cancel`, ana).expect(409);
    await book(ana).expect(201);
  });

  it('un cliente no ve ni cancela las reservas de otro', async () => {
    const { id } = (await book(ana)).body as BookingResponse;
    const beto = await app.customer('beto@example.com');

    await app.http('post', `/v1/bookings/${id}/cancel`, beto).expect(404);
    expect((await app.http('get', '/v1/bookings/mine', beto)).body).toEqual([]);
    expect((await app.http('get', '/v1/bookings/mine', ana)).body).toHaveLength(1);
    await app.http('get', '/v1/bookings?date=2030-01-12', beto).expect(403);
  });

  it('el administrador ve las reservas del día y puede cancelarlas', async () => {
    // A las 23 en la cancha, en UTC ya es el día 13: igual cuenta para el 12.
    const { id } = (await book(ana, '2030-01-12T23:00:00-03:00')).body as BookingResponse;

    const day = await app.http('get', '/v1/bookings?date=2030-01-12', admin).expect(200);
    expect(day.body).toEqual([
      expect.objectContaining({
        id,
        customer: { fullName: 'Ana Pérez', email: 'ana@example.com' },
      }),
    ]);
    expect((await app.http('get', '/v1/bookings?date=2030-01-13', admin)).body).toEqual([]);
    await app.http('post', `/v1/bookings/${id}/cancel`, admin).expect(200);
  });

  it('no permite cancelar un turno que ya empezó', async () => {
    const [{ id }] = await app.db.query<{ id: string }[]>(
      `INSERT INTO bookings (court_id, user_id, starts_at, ends_at, total_price)
       VALUES ($1, $2, now() - interval '10 minutes', now() + interval '50 minutes', 1000)
       RETURNING id`,
      [court.id, ana.userId],
    );

    await app.http('post', `/v1/bookings/${id}/cancel`, ana).expect(409);
  });

  it('un cambio de tarifa no altera las reservas hechas', async () => {
    await book(ana).expect(201);

    await app
      .http('patch', `/v1/courts/${court.id}`, admin)
      .send({ basePrice: '90000.00' })
      .expect(200);

    const [booking] = (await app.http('get', '/v1/bookings/mine', ana)).body as BookingResponse[];
    expect(booking.totalPrice).toBe('52000.00');
  });

  it('si el servicio de precios no responde, avisa y no guarda la reserva', async () => {
    Logger.overrideLogger(false);
    // Puerto 9: ahí no hay ningún servicio escuchando.
    const config = new ConfigService<Env, true>({ PRICING_URL: 'http://127.0.0.1:9' });
    const appWithoutPricing = await TestApp.start(new PricingClient(config));
    try {
      await appWithoutPricing
        .http('post', '/v1/bookings', ana)
        .send({ courtId: court.id, startsAt: SATURDAY_20H })
        .expect(503);
      expect(await countBookings()).toBe(0);
    } finally {
      await appWithoutPricing.stop();
    }
  });
});
