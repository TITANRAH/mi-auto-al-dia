import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { CurrentWorkshopId } from '../common/decorators/current-workshop-id.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { ParseIdPipe } from '../common/pipes/parse-id.pipe.js';
import type { AuthenticatedUser } from '../common/types/request-context.js';
import { UserRole } from '../generated/prisma/client.js';
import { RegisterOrderDto } from './dto/register-order.dto.js';
import type { Order, OrderSummary } from './orders.repository.js';
import { OrdersService } from './orders.service.js';

@Controller('vehicles/:vehicleId/orders')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.TALLER)
export class VehicleOrdersController {
  constructor(
    @Inject(OrdersService) private readonly ordersService: OrdersService,
  ) {}

  @Get()
  list(
    @CurrentWorkshopId() workshopId: number,
    @Param('vehicleId', ParseIdPipe) vehicleId: number,
  ): Promise<OrderSummary[]> {
    return this.ordersService.listByVehicle(workshopId, vehicleId);
  }

  @Post()
  register(
    @CurrentWorkshopId() workshopId: number,
    @CurrentUser() user: AuthenticatedUser,
    @Param('vehicleId', ParseIdPipe) vehicleId: number,
    @Body() body: RegisterOrderDto,
  ): Promise<Order> {
    return this.ordersService.register(
      workshopId,
      user.userId,
      vehicleId,
      body,
    );
  }
}
