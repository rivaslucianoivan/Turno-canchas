import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { hash, verify } from 'argon2';
import type { User } from '../users/user.entity.js';
import { UsersService } from '../users/users.service.js';
import type { TokenPayload } from './auth-user.js';
import { LoginDto, RegisterDto, SessionResponse, UserResponse } from './dto/auth.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
  ) {}

  async register({ email, fullName, password }: RegisterDto): Promise<SessionResponse> {
    const passwordHash = await hash(password);
    const user = await this.users.create({ email, fullName: fullName.trim(), passwordHash });
    return this.createSession(user);
  }

  async login({ email, password }: LoginDto): Promise<SessionResponse> {
    const user = await this.users.findWithPasswordHash(email);
    if (!user || !(await verify(user.passwordHash, password))) {
      // El mismo mensaje en los dos casos, para no revelar qué emails tienen cuenta.
      throw new UnauthorizedException('Email o contraseña incorrectos');
    }
    return this.createSession(user);
  }

  async getProfile(userId: string): Promise<UserResponse> {
    const user = await this.users.findById(userId);
    if (!user) throw new UnauthorizedException('La cuenta ya no existe');
    return UserResponse.from(user);
  }

  private async createSession(user: User): Promise<SessionResponse> {
    const payload: TokenPayload = { sub: user.id, role: user.role };
    return { accessToken: await this.jwt.signAsync(payload), user: UserResponse.from(user) };
  }
}
