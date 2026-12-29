import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { CatalogsModule } from '../catalogs/catalogs.module.js';
import { VehiclesModule } from '../vehicles/vehicles.module.js';
import { OrdersController } from './orders.controller.js';
import { OrdersRepository } from './orders.repository.js';
import { OrdersService } from './orders.service.js';
import { VehicleOrdersController } from './vehicle-orders.controller.js';

@Module({
  imports: [AuthModule, VehiclesModule, CatalogsModule],
  controllers: [VehicleOrdersController, OrdersController],
  providers: [OrdersService, OrdersRepository],
})
export class OrdersModule {}
