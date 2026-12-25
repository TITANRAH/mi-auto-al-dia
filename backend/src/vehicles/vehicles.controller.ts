import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentWorkshopId } from '../common/decorators/current-workshop-id.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { ParseIdPipe } from '../common/pipes/parse-id.pipe.js';
import { UserRole } from '../generated/prisma/client.js';
import { ListVehiclesDto } from './dto/list-vehicles.dto.js';
import { VehicleDto } from './dto/vehicle.dto.js';
import type { Vehicle } from './vehicles.repository.js';
import { VehiclesService, type VehiclesPage } from './vehicles.service.js';

@Controller('vehicles')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.TALLER)
export class VehiclesController {
  constructor(
    @Inject(VehiclesService) private readonly vehiclesService: VehiclesService,
  ) {}

  @Get()
  list(
    @CurrentWorkshopId() workshopId: number,
    @Query() query: ListVehiclesDto,
  ): Promise<VehiclesPage> {
    return this.vehiclesService.list(
      workshopId,
      query.search,
      Number(query.page),
    );
  }

  @Get(':id')
  getById(
    @CurrentWorkshopId() workshopId: number,
    @Param('id', ParseIdPipe) id: number,
  ): Promise<Vehicle> {
    return this.vehiclesService.getById(workshopId, id);
  }

  @Patch(':id')
  update(
    @CurrentWorkshopId() workshopId: number,
    @Param('id', ParseIdPipe) id: number,
    @Body() body: VehicleDto,
  ): Promise<Vehicle> {
    return this.vehiclesService.update(workshopId, id, body);
  }
}
