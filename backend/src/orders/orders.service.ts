import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DiagnosticTypesService } from '../catalogs/diagnostic-types.service.js';
import { VehiclesService } from '../vehicles/vehicles.service.js';
import { ORDER_STATUS } from './order-status.js';
import {
  OrdersRepository,
  type NewOrder,
  type Order,
  type OrderCorrections,
  type OrderSummary,
} from './orders.repository.js';

const PAGE_SIZE = 20;

export type OrderData = Omit<NewOrder, 'diagnosticValue'>;

export interface OrdersPage {
  items: OrderSummary[];
  total: number;
  page: number;
  pageSize: number;
}

@Injectable()
export class OrdersService {
  constructor(
    @Inject(OrdersRepository) private readonly repository: OrdersRepository,
    @Inject(VehiclesService) private readonly vehicles: VehiclesService,
    @Inject(DiagnosticTypesService)
    private readonly diagnosticTypes: DiagnosticTypesService,
  ) {}

  async register(
    workshopId: number,
    userId: number,
    vehicleId: number,
    data: OrderData,
  ): Promise<Order> {
    await this.vehicles.getById(workshopId, vehicleId);

    const diagnostic = await this.diagnosticTypes.findActive(
      workshopId,
      data.diagnosticTypeId,
    );
    if (!diagnostic) {
      throw new BadRequestException('Elige un diagnóstico de la lista');
    }

    const order = await this.repository.create(workshopId, userId, vehicleId, {
      ...data,
      diagnosticValue: diagnostic.price,
    });
    if (!order) {
      throw new ConflictException('Este vehículo ya tiene una orden abierta');
    }
    return order;
  }

  async getById(workshopId: number, id: number): Promise<Order> {
    const order = await this.repository.findById(workshopId, id);
    if (!order) throw new NotFoundException('La orden no existe');
    return order;
  }

  async listByVehicle(
    workshopId: number,
    vehicleId: number,
  ): Promise<OrderSummary[]> {
    await this.vehicles.getById(workshopId, vehicleId);
    return this.repository.findByVehicle(workshopId, vehicleId);
  }

  async listOpen(workshopId: number, page: number): Promise<OrdersPage> {
    const { items, total } = await this.repository.findOpenPage(
      workshopId,
      page,
      PAGE_SIZE,
    );
    return { items, total, page, pageSize: PAGE_SIZE };
  }

  async update(
    workshopId: number,
    id: number,
    corrections: OrderCorrections,
  ): Promise<Order> {
    const { status } = await this.getById(workshopId, id);
    const updated =
      status.id === ORDER_STATUS.RECIBIDO
        ? await this.repository.update(workshopId, id, corrections)
        : null;
    if (!updated) {
      throw new ConflictException(
        'Solo se puede corregir una orden en estado Recibido',
      );
    }
    return updated;
  }
}
