import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { COURT, TestApp, type Session } from './support/test-app.js';

describe('Canchas', () => {
  let app: TestApp;
  let admin: Session;

  beforeAll(async () => {
    app = await TestApp.start();
  });
  beforeEach(async () => {
    await app.reset();
    admin = await app.admin();
  });
  afterAll(() => app.stop());

  it('el administrador crea una cancha y cualquiera puede verla', async () => {
    await app
      .http('post', '/v1/courts', admin)
      .send({ ...COURT, basePrice: '40000' })
      .expect(201);

    const response = await app.http('get', '/v1/courts').expect(200);

    expect(response.body).toEqual([expect.objectContaining(COURT)]);
  });

  it('un cliente no puede crear ni modificar canchas', async () => {
    const court = await app.court(admin);
    const customer = await app.customer();

    await app.http('post', '/v1/courts', customer).send(COURT).expect(403);
    await app
      .http('patch', `/v1/courts/${court.id}`, customer)
      .send({ basePrice: '1.00' })
      .expect(403);
    await app.http('post', '/v1/courts').send(COURT).expect(401);
  });

  it('modifica solo los campos enviados', async () => {
    const court = await app.court(admin);

    const response = await app
      .http('patch', `/v1/courts/${court.id}`, admin)
      .send({ basePrice: '45000.00' })
      .expect(200);

    expect(response.body).toEqual(Object.assign(court, { basePrice: '45000.00' }));
  });

  it('una cancha desactivada solo la ve el administrador', async () => {
    const court = await app.court(admin);
    const customer = await app.customer();

    await app.http('patch', `/v1/courts/${court.id}`, admin).send({ isActive: false }).expect(200);

    expect((await app.http('get', '/v1/courts')).body).toEqual([]);
    await app.http('get', `/v1/courts/${court.id}/availability?date=2030-01-12`).expect(404);
    const all = await app.http('get', '/v1/courts/all', admin).expect(200);
    expect(all.body).toEqual([Object.assign(court, { isActive: false })]);
    await app.http('get', '/v1/courts/all', customer).expect(403);
  });

  it('no admite dos canchas con el mismo nombre', async () => {
    await app.court(admin);

    await app.http('post', '/v1/courts', admin).send(COURT).expect(409);
  });

  it.each([
    ['cierra antes de abrir', { opensAt: '20:00', closesAt: '10:00' }],
    ['precio negativo', { basePrice: '-1' }],
    ['precio con tres decimales', { basePrice: '10.999' }],
    ['hora inexistente', { opensAt: '25:00' }],
    ['duración no admitida', { slotMinutes: 45 }],
    ['nombre nulo', { name: null }],
  ])('rechaza una cancha con datos inválidos: %s', async (_case, change) => {
    const court = await app.court(admin, { name: 'Otra' });

    await app
      .http('post', '/v1/courts', admin)
      .send({ ...COURT, ...change })
      .expect(400);
    await app.http('patch', `/v1/courts/${court.id}`, admin).send(change).expect(400);
  });
});
