import { createServer, type RequestListener, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { Env } from '../config/env.js';
import { PricingClient } from './pricing.client.js';

let server: Server | undefined;

/** Levanta un servicio de precios falso que responde lo que indique la prueba. */
async function clientFor(listener: RequestListener): Promise<PricingClient> {
  const fake = createServer(listener);
  server = fake;
  await new Promise<void>((resolve) => fake.listen(0, '127.0.0.1', resolve));
  const { port } = fake.address() as AddressInfo;
  const config = new ConfigService<Env, true>({ PRICING_URL: `http://127.0.0.1:${port}` });
  return new PricingClient(config);
}

const quote = (client: PricingClient) =>
  client.quote('40000.00', new Date('2030-01-12T23:00:00Z'), new Date('2030-01-10T18:00:00Z'));

describe('PricingClient', () => {
  beforeAll(() => Logger.overrideLogger(false));

  afterEach(() => {
    server?.closeAllConnections();
    server?.close();
  });

  it('devuelve el precio total', async () => {
    const client = await clientFor((_request, response) => {
      response.end(JSON.stringify({ total_price: '56000.00' }));
    });

    await expect(quote(client)).resolves.toBe('56000.00');
  });

  it('informa que el servicio no está disponible si responde con error', async () => {
    const client = await clientFor((_request, response) => {
      response.writeHead(500).end();
    });

    await expect(quote(client)).rejects.toThrow(ServiceUnavailableException);
  });

  it('no espera para siempre a un servicio colgado', async () => {
    const client = await clientFor(() => {
      // Nunca responde.
    });

    await expect(quote(client)).rejects.toThrow(ServiceUnavailableException);
  }, 4000);
});
