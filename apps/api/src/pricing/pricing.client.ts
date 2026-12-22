import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';

const TIMEOUT_MS = 2000;

interface QuoteBody {
  total_price: string;
}

/** Habla con el servicio de precios (FastAPI). */
@Injectable()
export class PricingClient {
  private readonly logger = new Logger(PricingClient.name);
  private readonly baseUrl: string;

  constructor(config: ConfigService<Env, true>) {
    this.baseUrl = config.get('PRICING_URL', { infer: true });
  }

  /** Precio final de un turno. */
  async quote(basePrice: string, startsAt: Date, bookedAt: Date): Promise<string> {
    const body = await this.post<QuoteBody>('/v1/quotes', {
      base_price: basePrice,
      starts_at: startsAt,
      booked_at: bookedAt,
    });
    return body.total_price;
  }

  /** Precio final de varios turnos en un solo pedido, en el mismo orden. */
  async quoteMany(basePrice: string, startsAt: Date[], bookedAt: Date): Promise<string[]> {
    if (startsAt.length === 0) return [];
    const body = await this.post<{ quotes: QuoteBody[] }>('/v1/quotes/batch', {
      base_price: basePrice,
      starts_at: startsAt,
      booked_at: bookedAt,
    });
    return body.quotes.map((quote) => quote.total_price);
  }

  private async post<T>(path: string, payload: object): Promise<T> {
    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        // Sin un límite, un servicio colgado dejaría colgada también a esta API.
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok) throw new Error(`respondió ${response.status}`);
      return (await response.json()) as T;
    } catch (error) {
      this.logger.error(`Falló el servicio de precios en ${path}: ${String(error)}`);
      throw new ServiceUnavailableException(
        'No pudimos calcular el precio. Probá de nuevo en unos minutos.',
      );
    }
  }
}
