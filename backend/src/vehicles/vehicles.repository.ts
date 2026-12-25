import { Inject, Injectable } from '@nestjs/common';
import { normalizePlate } from '../common/validation/plate.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

export interface NamedItem {
  id: number;
  name: string;
}

export interface Vehicle {
  id: number;
  plate: string;
  year: number;
  color: string | null;
  brand: NamedItem;
  model: NamedItem;
  client: NamedItem;
  hasOrders: boolean;
}

export interface VehicleData {
  plate: string;
  modelId: number;
  year: number;
  color?: string | null;
}

const VEHICLE_COLUMNS = {
  id: true,
  plate: true,
  year: true,
  color: true,
  client: { select: { id: true, name: true } },
  carModel: {
    select: {
      id: true,
      name: true,
      brand: { select: { id: true, name: true } },
    },
  },
  _count: { select: { workOrders: true } },
} as const;

type VehicleRow = Prisma.VehicleGetPayload<{ select: typeof VEHICLE_COLUMNS }>;

@Injectable()
export class VehiclesRepository {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async modelExists(id: number): Promise<boolean> {
    return (await this.prisma.carModel.count({ where: { id } })) === 1;
  }

  async isPlateInWorkshop(workshopId: number, plate: string): Promise<boolean> {
    const count = await this.prisma.vehicle.count({
      where: { plate, client: linkedTo(workshopId) },
    });
    return count === 1;
  }

  create(clientId: number, data: VehicleData): Promise<Vehicle | null> {
    return nullIfPlateIsTaken(
      this.prisma.vehicle.create({
        data: { ...toColumns(data), clientId },
        select: VEHICLE_COLUMNS,
      }),
    );
  }

  update(
    workshopId: number,
    id: number,
    data: VehicleData,
    plateChanges: boolean,
  ): Promise<Vehicle | null> {
    return nullIfPlateIsTaken(
      this.prisma.vehicle.update({
        where: {
          id,
          client: linkedTo(workshopId),
          workOrders: plateChanges ? { none: {} } : undefined,
        },
        data: toColumns(data),
        select: VEHICLE_COLUMNS,
      }),
    );
  }

  async findById(workshopId: number, id: number): Promise<Vehicle | null> {
    const row = await this.prisma.vehicle.findUnique({
      where: { id, client: linkedTo(workshopId) },
      select: VEHICLE_COLUMNS,
    });
    return row && toVehicle(row);
  }

  async findByClient(clientId: number): Promise<Vehicle[]> {
    const rows = await this.prisma.vehicle.findMany({
      where: { clientId },
      select: VEHICLE_COLUMNS,
      orderBy: { plate: 'asc' },
    });
    return rows.map(toVehicle);
  }

  async findPage(
    workshopId: number,
    search: string,
    page: number,
    pageSize: number,
  ): Promise<{ items: Vehicle[]; total: number }> {
    const matches: Prisma.VehicleWhereInput[] = [
      {
        client: {
          name: {
            contains: search.replace(/[\\%_]/g, '\\$&'),
            mode: 'insensitive',
          },
        },
      },
    ];
    const plate = normalizePlate(search);
    if (/^[A-Z0-9]+$/.test(plate)) matches.push({ plate: { contains: plate } });
    const where: Prisma.VehicleWhereInput = {
      client: linkedTo(workshopId),
      OR: matches,
    };

    const [rows, total] = await Promise.all([
      this.prisma.vehicle.findMany({
        where,
        select: VEHICLE_COLUMNS,
        orderBy: { plate: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.vehicle.count({ where }),
    ]);
    return { items: rows.map(toVehicle), total };
  }
}

function linkedTo(workshopId: number) {
  return { workshopLinks: { some: { workshopId } } };
}

function toColumns({ modelId, ...data }: VehicleData) {
  return { ...data, carModelId: modelId };
}

function toVehicle({ carModel, _count, ...vehicle }: VehicleRow): Vehicle {
  const { brand, ...model } = carModel;
  return { ...vehicle, brand, model, hasOrders: _count.workOrders > 0 };
}

async function nullIfPlateIsTaken(
  operation: Promise<VehicleRow>,
): Promise<Vehicle | null> {
  try {
    return toVehicle(await operation);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      return null;
    }
    throw error;
  }
}
