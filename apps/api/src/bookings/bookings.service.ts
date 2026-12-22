import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { And, LessThan, MoreThan, MoreThanOrEqual, Repository } from 'typeorm';
import type { AuthUser } from '../auth/auth-user.js';
import { violatesConstraint } from '../common/database-errors.js';
import { startOfVenueDay } from '../common/venue-time.js';
import { CourtsService } from '../courts/courts.service.js';
import { PricingClient } from '../pricing/pricing.client.js';
import { Booking } from './booking.entity.js';
import {
  AdminBookingResponse,
  BookingResponse,
  CreateBookingDto,
  SlotResponse,
} from './dto/booking.dto.js';
import { buildSlots, findSlot, overlaps } from './slots.js';

@Injectable()
export class BookingsService {
  constructor(
    @InjectRepository(Booking) private readonly bookings: Repository<Booking>,
    private readonly courts: CourtsService,
    private readonly pricing: PricingClient,
  ) {}

  /** Turnos que todavía no empezaron, con su precio y si están libres. */
  async getAvailability(courtId: string, date: string): Promise<SlotResponse[]> {
    const now = new Date();
    const court = await this.courts.getActive(courtId);
    const slots = buildSlots(court, date).filter((slot) => slot.startsAt > now);
    const lastSlot = slots.at(-1);
    if (!lastSlot) return [];

    const [taken, prices] = await Promise.all([
      this.bookings.findBy({
        courtId,
        status: 'confirmed',
        startsAt: LessThan(lastSlot.endsAt),
        endsAt: MoreThan(slots[0].startsAt),
      }),
      this.pricing.quoteMany(
        court.basePrice,
        slots.map((slot) => slot.startsAt),
        now,
      ),
    ]);
    return slots.map((slot, index) => ({
      ...slot,
      isAvailable: !taken.some((booking) => overlaps(slot, booking)),
      price: prices[index],
    }));
  }

  async create(userId: string, dto: CreateBookingDto): Promise<BookingResponse> {
    const now = new Date();
    const court = await this.courts.getActive(dto.courtId);
    const slot = findSlot(court, new Date(dto.startsAt));
    if (!slot) throw new BadRequestException('Ese horario no es un turno de la cancha');
    if (slot.startsAt <= now) throw new BadRequestException('Ese turno ya empezó');

    const totalPrice = await this.pricing.quote(court.basePrice, slot.startsAt, now);
    try {
      // No se consulta antes si está libre: dos pedidos simultáneos verían lo mismo.
      // Se intenta guardar, y la base acepta uno solo.
      const { id } = await this.bookings.save(
        this.bookings.create({ courtId: court.id, userId, ...slot, totalPrice }),
      );
      return await this.getResponse(id);
    } catch (error) {
      if (violatesConstraint(error, 'bookings_no_overlap')) {
        throw new ConflictException('Ese turno ya está reservado');
      }
      throw error;
    }
  }

  async findByUser(userId: string): Promise<BookingResponse[]> {
    const bookings = await this.bookings.find({
      where: { userId },
      relations: { court: true },
      order: { startsAt: 'DESC' },
    });
    return bookings.map((booking) => BookingResponse.from(booking));
  }

  async findByDate(date: string): Promise<AdminBookingResponse[]> {
    const from = startOfVenueDay(date);
    const to = from.plus({ days: 1 });
    const bookings = await this.bookings.find({
      where: { startsAt: And(MoreThanOrEqual(from.toJSDate()), LessThan(to.toJSDate())) },
      relations: { court: true, user: true },
      order: { startsAt: 'ASC', court: { name: 'ASC' } },
    });
    return bookings.map((booking) => AdminBookingResponse.from(booking));
  }

  async cancel(id: string, user: AuthUser): Promise<BookingResponse> {
    // Un cliente solo encuentra sus reservas. Si es de otro, recibe 404: ni sabe que existe.
    const booking = await this.bookings.findOneBy(
      user.role === 'admin' ? { id } : { id, userId: user.id },
    );
    if (!booking) throw new NotFoundException('La reserva no existe');

    const now = new Date();
    if (booking.startsAt <= now) {
      throw new ConflictException('No se puede cancelar un turno que ya empezó');
    }
    // La condición va en el UPDATE: si llegan dos cancelaciones juntas, solo una cambia algo.
    const { affected } = await this.bookings.update(
      { id, status: 'confirmed' },
      { status: 'cancelled', cancelledAt: now },
    );
    if (!affected) throw new ConflictException('La reserva ya estaba cancelada');
    return this.getResponse(id);
  }

  private async getResponse(id: string): Promise<BookingResponse> {
    const booking = await this.bookings.findOneOrFail({
      where: { id },
      relations: { court: true },
    });
    return BookingResponse.from(booking);
  }
}
