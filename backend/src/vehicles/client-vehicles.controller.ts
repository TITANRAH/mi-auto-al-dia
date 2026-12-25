import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentWorkshopId } from '../common/decorators/current-workshop-id.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { ParseIdPipe } from '../common/pipes/parse-id.pipe.js';
import { UserRole } from '../generated/prisma/client.js';
import { VehicleDto } from './dto/vehicle.dto.js';
import type { Vehicle } from './vehicles.repository.js';
import { VehiclesService } from './vehicles.service.js';

@Controller('clients/:clientId/vehicles')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.TALLER)
export class ClientVehiclesController {
  constructor(
    @Inject(VehiclesService) private readonly vehiclesService: VehiclesService,
  ) {}

  @Get()
  list(
    @CurrentWorkshopId() workshopId: number,
    @Param('clientId', ParseIdPipe) clientId: number,
  ): Promise<Vehicle[]> {
    return this.vehiclesService.listByClient(workshopId, clientId);
  }

  @Post()
  register(
    @CurrentWorkshopId() workshopId: number,
    @Param('clientId', ParseIdPipe) clientId: number,
    @Body() body: VehicleDto,
  ): Promise<Vehicle> {
    return this.vehiclesService.register(workshopId, clientId, body);
  }
}
