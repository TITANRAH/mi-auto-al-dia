import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ClientsService } from '../clients/clients.service.js';
import {
  VehiclesRepository,
  type Vehicle,
  type VehicleData,
} from './vehicles.repository.js';

const PAGE_SIZE = 20;

export interface VehiclesPage {
  items: Vehicle[];
  total: number;
  page: number;
  pageSize: number;
}

@Injectable()
export class VehiclesService {
  constructor(
    @Inject(VehiclesRepository) private readonly repository: VehiclesRepository,
    @Inject(ClientsService) private readonly clients: ClientsService,
  ) {}

  async register(
    workshopId: number,
    clientId: number,
    data: VehicleData,
  ): Promise<Vehicle> {
    await this.clients.getById(workshopId, clientId);
    await this.checkModelExists(data.modelId);

    const vehicle = await this.repository.create(clientId, data);
    return vehicle ?? this.rejectPlate(workshopId, data.plate);
  }

  async listByClient(workshopId: number, clientId: number): Promise<Vehicle[]> {
    await this.clients.getById(workshopId, clientId);
    return this.repository.findByClient(clientId);
  }

  async list(
    workshopId: number,
    search: string,
    page: number,
  ): Promise<VehiclesPage> {
    const { items, total } = await this.repository.findPage(
      workshopId,
      search,
      page,
      PAGE_SIZE,
    );
    return { items, total, page, pageSize: PAGE_SIZE };
  }

  async getById(workshopId: number, id: number): Promise<Vehicle> {
    const vehicle = await this.repository.findById(workshopId, id);
    if (!vehicle) throw new NotFoundException('El vehículo no existe');
    return vehicle;
  }

  async update(
    workshopId: number,
    id: number,
    data: VehicleData,
  ): Promise<Vehicle> {
    const current = await this.getById(workshopId, id);
    const plateChanges = data.plate !== current.plate;
    if (plateChanges && current.hasOrders) {
      throw new ConflictException(
        'No se puede cambiar la patente de un vehículo con órdenes de trabajo',
      );
    }
    await this.checkModelExists(data.modelId);

    const vehicle = await this.repository.update(
      workshopId,
      id,
      data,
      plateChanges,
    );
    return vehicle ?? this.rejectPlate(workshopId, data.plate);
  }

  private async checkModelExists(modelId: number): Promise<void> {
    if (!(await this.repository.modelExists(modelId))) {
      throw new BadRequestException('Elige un modelo de la lista');
    }
  }

  private async rejectPlate(workshopId: number, plate: string): Promise<never> {
    const isOwn = await this.repository.isPlateInWorkshop(workshopId, plate);
    throw new ConflictException(
      isOwn
        ? 'Esta patente ya está registrada en tu taller'
        : 'No se puede registrar esta patente',
    );
  }
}
