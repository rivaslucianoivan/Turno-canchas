import { IsISO8601, IsUUID, Matches } from 'class-validator';
import type { Sport } from '../../courts/court.entity.js';
import type { Booking, BookingStatus } from '../booking.entity.js';

export class CreateBookingDto {
  @IsUUID()
  courtId: string;

  /** Inicio del turno, con zona horaria. @example 2030-01-12T20:00:00-03:00 */
  @IsISO8601({ strict: true })
  @Matches(/T.*(Z|[+-]\d{2}:\d{2})$/, { message: 'startsAt debe incluir hora y zona horaria' })
  startsAt: string;
}

export class SlotResponse {
  startsAt: Date;
  endsAt: Date;
  isAvailable: boolean;
  /** @example 56000.00 */
  price: string;
}

export class BookingCourtResponse {
  id: string;
  name: string;
  sport: Sport;
}

export class BookingResponse {
  id: string;
  court: BookingCourtResponse;
  startsAt: Date;
  endsAt: Date;
  /** @example 56000.00 */
  totalPrice: string;
  status: BookingStatus;
  cancelledAt: Date | null;

  static from(booking: Booking): BookingResponse {
    const { id, name, sport } = booking.court;
    return {
      id: booking.id,
      court: { id, name, sport },
      startsAt: booking.startsAt,
      endsAt: booking.endsAt,
      totalPrice: booking.totalPrice,
      status: booking.status,
      cancelledAt: booking.cancelledAt,
    };
  }
}

export class BookingCustomerResponse {
  fullName: string;
  email: string;
}

/** Lo que ve el administrador: incluye quién reservó. */
export class AdminBookingResponse extends BookingResponse {
  customer: BookingCustomerResponse;

  static override from(booking: Booking): AdminBookingResponse {
    const { fullName, email } = booking.user;
    return Object.assign(BookingResponse.from(booking), { customer: { fullName, email } });
  }
}
