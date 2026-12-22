import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CourtsModule } from '../courts/courts.module.js';
import { PricingModule } from '../pricing/pricing.module.js';
import { Booking } from './booking.entity.js';
import { BookingsController } from './bookings.controller.js';
import { BookingsService } from './bookings.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Booking]), CourtsModule, PricingModule],
  controllers: [BookingsController],
  providers: [BookingsService],
})
export class BookingsModule {}
