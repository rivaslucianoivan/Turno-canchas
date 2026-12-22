import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { violatesConstraint } from '../common/database-errors.js';
import { User } from './user.entity.js';

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private readonly users: Repository<User>) {}

  async create(data: Pick<User, 'email' | 'fullName' | 'passwordHash'>): Promise<User> {
    try {
      return await this.users.save(this.users.create(data));
    } catch (error) {
      if (violatesConstraint(error, 'users_email_key')) {
        throw new ConflictException('Ya existe una cuenta con ese email');
      }
      throw error;
    }
  }

  findById(id: string): Promise<User | null> {
    return this.users.findOneBy({ id });
  }

  /** Único lugar que lee el hash de la contraseña. */
  findWithPasswordHash(email: string): Promise<User | null> {
    return this.users.findOne({
      where: { email },
      select: { id: true, email: true, fullName: true, role: true, passwordHash: true },
    });
  }
}
