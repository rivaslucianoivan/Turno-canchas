import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { violatesConstraint } from '../common/database-errors.js';
import { Court } from './court.entity.js';
import { CreateCourtDto, UpdateCourtDto } from './dto/court.dto.js';

@Injectable()
export class CourtsService {
  constructor(@InjectRepository(Court) private readonly courts: Repository<Court>) {}

  findActive(): Promise<Court[]> {
    return this.courts.find({ where: { isActive: true }, order: { name: 'ASC' } });
  }

  /** Incluye las desactivadas, para poder volver a activarlas. */
  findAll(): Promise<Court[]> {
    return this.courts.find({ order: { name: 'ASC' } });
  }

  async getActive(id: string): Promise<Court> {
    const court = await this.courts.findOneBy({ id, isActive: true });
    if (!court) throw new NotFoundException('La cancha no existe');
    return court;
  }

  create(dto: CreateCourtDto): Promise<Court> {
    return this.save(this.courts.create(dto));
  }

  async update(id: string, dto: UpdateCourtDto): Promise<Court> {
    const court = await this.courts.findOneBy({ id });
    if (!court) throw new NotFoundException('La cancha no existe');
    return this.save(this.courts.merge(court, dto));
  }

  private async save(court: Court): Promise<Court> {
    try {
      const { id } = await this.courts.save(court);
      // Se vuelve a leer para responder con el formato que guardó la base.
      return await this.courts.findOneByOrFail({ id });
    } catch (error) {
      if (violatesConstraint(error, 'courts_name_key')) {
        throw new ConflictException('Ya existe una cancha con ese nombre');
      }
      if (violatesConstraint(error, 'courts_valid_hours')) {
        throw new BadRequestException('La hora de cierre debe ser posterior a la de apertura');
      }
      throw error;
    }
  }
}
