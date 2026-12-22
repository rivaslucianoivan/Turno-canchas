import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { Public, Roles } from '../auth/decorators.js';
import { Court } from './court.entity.js';
import { CourtsService } from './courts.service.js';
import { CreateCourtDto, UpdateCourtDto } from './dto/court.dto.js';

@Controller('v1/courts')
export class CourtsController {
  constructor(private readonly courts: CourtsService) {}

  @Public()
  @Get()
  findActive(): Promise<Court[]> {
    return this.courts.findActive();
  }

  @ApiBearerAuth()
  @Roles('admin')
  @Get('all')
  findAll(): Promise<Court[]> {
    return this.courts.findAll();
  }

  @ApiBearerAuth()
  @Roles('admin')
  @Post()
  create(@Body() dto: CreateCourtDto): Promise<Court> {
    return this.courts.create(dto);
  }

  @ApiBearerAuth()
  @Roles('admin')
  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateCourtDto): Promise<Court> {
    return this.courts.update(id, dto);
  }
}
