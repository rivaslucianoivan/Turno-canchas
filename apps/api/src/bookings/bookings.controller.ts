import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth-user.js';
import { CurrentUser, Public, Roles } from '../auth/decorators.js';
import { DateQueryDto } from '../common/date-query.dto.js';
import { BookingsService } from './bookings.service.js';
import {
  AdminBookingResponse,
  BookingResponse,
  CreateBookingDto,
  SlotResponse,
} from './dto/booking.dto.js';

@Controller('v1')
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  @Public()
  @Get('courts/:id/availability')
  getAvailability(
    @Param('id', ParseUUIDPipe) courtId: string,
    @Query() { date }: DateQueryDto,
  ): Promise<SlotResponse[]> {
    return this.bookings.getAvailability(courtId, date);
  }

  @ApiBearerAuth()
  @Post('bookings')
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateBookingDto): Promise<BookingResponse> {
    return this.bookings.create(user.id, dto);
  }

  @ApiBearerAuth()
  @Get('bookings/mine')
  findMine(@CurrentUser() user: AuthUser): Promise<BookingResponse[]> {
    return this.bookings.findByUser(user.id);
  }

  @ApiBearerAuth()
  @Roles('admin')
  @Get('bookings')
  findByDate(@Query() { date }: DateQueryDto): Promise<AdminBookingResponse[]> {
    return this.bookings.findByDate(date);
  }

  @ApiBearerAuth()
  @Post('bookings/:id/cancel')
  @HttpCode(HttpStatus.OK)
  cancel(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
  ): Promise<BookingResponse> {
    return this.bookings.cancel(id, user);
  }
}
