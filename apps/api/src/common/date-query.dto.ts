import { IsISO8601, Matches } from 'class-validator';

export class DateQueryDto {
  /** Día en hora de la cancha. @example 2030-01-12 */
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date debe tener el formato AAAA-MM-DD' })
  @IsISO8601({ strict: true }, { message: 'date debe ser una fecha que exista' })
  date: string;
}
