import { PartialType } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsString, Length, Matches, ValidateIf } from 'class-validator';
import { SLOT_MINUTES, SPORTS, type Sport } from '../court.entity.js';

export class CreateCourtDto {
  /** @example Fútbol 5 - Cancha 3 */
  @IsString()
  @Length(1, 100)
  @Matches(/\S/, { message: 'name no puede estar vacío' })
  name: string;

  @IsIn(SPORTS)
  sport: Sport;

  /** @example 40000.00 */
  @IsString()
  @Matches(/^\d{1,8}(\.\d{1,2})?$/, {
    message: 'basePrice debe ser un texto con hasta 2 decimales, por ejemplo "40000.00"',
  })
  basePrice: string;

  /** @example 10:00 */
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: 'opensAt debe tener el formato HH:MM' })
  opensAt: string;

  /** Hasta 24:00 (medianoche). @example 23:00 */
  @Matches(/^(([01]\d|2[0-3]):[0-5]\d|24:00)$/, {
    message: 'closesAt debe tener el formato HH:MM, hasta 24:00',
  })
  closesAt: string;

  @IsIn(SLOT_MINUTES)
  slotMinutes: number;
}

// Todos los campos son opcionales, pero si vienen no pueden ser null.
export class UpdateCourtDto extends PartialType(CreateCourtDto, { skipNullProperties: false }) {
  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  isActive?: boolean;
}
