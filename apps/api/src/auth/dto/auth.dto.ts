import { IsEmail, IsString, Length, Matches, MaxLength } from 'class-validator';
import type { User, UserRole } from '../../users/user.entity.js';

export class LoginDto {
  /** @example ana@example.com */
  @IsEmail()
  @MaxLength(254)
  email: string;

  // El máximo evita que alguien envíe un texto enorme para saturar el cálculo del hash.
  @IsString()
  @Length(8, 128)
  password: string;
}

export class RegisterDto extends LoginDto {
  /** @example Ana Pérez */
  @IsString()
  @Length(1, 100)
  @Matches(/\S/, { message: 'fullName no puede estar vacío' })
  fullName: string;
}

export class UserResponse {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;

  /** Elige campo por campo qué se muestra, para no exponer nunca el hash. */
  static from({ id, email, fullName, role }: User): UserResponse {
    return { id, email, fullName, role };
  }
}

export class SessionResponse {
  accessToken: string;
  user: UserResponse;
}
