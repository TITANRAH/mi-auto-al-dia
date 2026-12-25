import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentWorkshopId } from '../common/decorators/current-workshop-id.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { ParseIdPipe } from '../common/pipes/parse-id.pipe.js';
import { UserRole } from '../generated/prisma/client.js';
import type { DiagnosticType } from './diagnostic-types.repository.js';
import { DiagnosticTypesService } from './diagnostic-types.service.js';
import { DiagnosticTypeStatusDto } from './dto/diagnostic-type-status.dto.js';
import { DiagnosticTypeDto } from './dto/diagnostic-type.dto.js';

@Controller('diagnostic-types')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.TALLER)
export class DiagnosticTypesController {
  constructor(
    @Inject(DiagnosticTypesService)
    private readonly diagnosticTypesService: DiagnosticTypesService,
  ) {}

  @Get()
  list(@CurrentWorkshopId() workshopId: number): Promise<DiagnosticType[]> {
    return this.diagnosticTypesService.list(workshopId);
  }

  @Post()
  create(
    @CurrentWorkshopId() workshopId: number,
    @Body() body: DiagnosticTypeDto,
  ): Promise<DiagnosticType> {
    return this.diagnosticTypesService.create(workshopId, body);
  }

  @Get(':id')
  getById(
    @CurrentWorkshopId() workshopId: number,
    @Param('id', ParseIdPipe) id: number,
  ): Promise<DiagnosticType> {
    return this.diagnosticTypesService.getById(workshopId, id);
  }

  @Patch(':id')
  update(
    @CurrentWorkshopId() workshopId: number,
    @Param('id', ParseIdPipe) id: number,
    @Body() body: DiagnosticTypeDto,
  ): Promise<DiagnosticType> {
    return this.diagnosticTypesService.update(workshopId, id, body);
  }

  @Patch(':id/status')
  setActive(
    @CurrentWorkshopId() workshopId: number,
    @Param('id', ParseIdPipe) id: number,
    @Body() body: DiagnosticTypeStatusDto,
  ): Promise<DiagnosticType> {
    return this.diagnosticTypesService.setActive(workshopId, id, body.active);
  }
}
