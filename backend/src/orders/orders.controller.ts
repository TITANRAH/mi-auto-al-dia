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
import { ListOrdersDto } from './dto/list-orders.dto.js';
import { UpdateOrderDto } from './dto/update-order.dto.js';
import type { Order } from './orders.repository.js';
import { OrdersService, type OrdersPage } from './orders.service.js';

@Controller('orders')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.TALLER)
export class OrdersController {
  constructor(
    @Inject(OrdersService) private readonly ordersService: OrdersService,
  ) {}

  @Get()
  listOpen(
    @CurrentWorkshopId() workshopId: number,
    @Query() query: ListOrdersDto,
  ): Promise<OrdersPage> {
    return this.ordersService.listOpen(workshopId, Number(query.page));
  }

  @Get(':id')
  getById(
    @CurrentWorkshopId() workshopId: number,
    @Param('id', ParseIdPipe) id: number,
  ): Promise<Order> {
    return this.ordersService.getById(workshopId, id);
  }

  @Patch(':id')
  update(
    @CurrentWorkshopId() workshopId: number,
    @Param('id', ParseIdPipe) id: number,
    @Body() body: UpdateOrderDto,
  ): Promise<Order> {
    return this.ordersService.update(workshopId, id, body);
  }
}
