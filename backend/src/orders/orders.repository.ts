import { Inject, Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ORDER_STATUS } from './order-status.js';

export interface OrderSummary {
  id: number;
  receivedAt: Date;
  status: { id: number; name: string };
  vehicle: { id: number; plate: string };
  client: { id: number; name: string };
}

export interface Order {
  id: number;
  receivedAt: Date;
  status: { id: number; name: string };
  mileage: number;
  reportedProblem: string;
  receptionNotes: string | null;
  diagnostic: { name: string; value: number };
  vehicle: {
    id: number;
    plate: string;
    brand: string;
    model: string;
    year: number;
    color: string | null;
  };
  client: { id: number; name: string; phone: string | null };
  workshop: { name: string; rut: string; address: string; phone: string };
}

export interface OrderCorrections {
  mileage: number;
  reportedProblem: string;
  receptionNotes?: string | null;
}

export interface NewOrder extends OrderCorrections {
  diagnosticTypeId: number;
  diagnosticValue: number;
}

const SUMMARY_COLUMNS = {
  id: true,
  receivedAt: true,
  currentStatus: { select: { id: true, name: true } },
  vehicle: {
    select: {
      id: true,
      plate: true,
      client: { select: { id: true, name: true } },
    },
  },
} as const;

const ORDER_COLUMNS = {
  id: true,
  receivedAt: true,
  mileage: true,
  reportedProblem: true,
  receptionNotes: true,
  diagnosticValue: true,
  currentStatus: { select: { id: true, name: true } },
  diagnosticType: { select: { name: true } },
  vehicle: {
    select: {
      id: true,
      plate: true,
      year: true,
      color: true,
      carModel: { select: { name: true, brand: { select: { name: true } } } },
      client: { select: { id: true, name: true, phone: true } },
    },
  },
  workshop: { select: { name: true, rut: true, address: true, phone: true } },
} as const;

type SummaryRow = Prisma.WorkOrderGetPayload<{
  select: typeof SUMMARY_COLUMNS;
}>;
type OrderRow = Prisma.WorkOrderGetPayload<{ select: typeof ORDER_COLUMNS }>;

const NEWEST_FIRST: Prisma.WorkOrderOrderByWithRelationInput[] = [
  { receivedAt: 'desc' },
  { id: 'desc' },
];

@Injectable()
export class OrdersRepository {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  create(
    workshopId: number,
    userId: number,
    vehicleId: number,
    data: NewOrder,
  ): Promise<Order | null> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id_vehiculo FROM vehiculo WHERE id_vehiculo = ${vehicleId} FOR UPDATE`;

      const openOrders = await tx.workOrder.count({
        where: { ...openIn(workshopId), vehicleId },
      });
      if (openOrders > 0) return null;

      const { id } = await tx.workOrder.create({
        data: {
          ...data,
          workshopId,
          vehicleId,
          currentStatusId: ORDER_STATUS.RECIBIDO,
        },
        select: { id: true },
      });
      await tx.statusHistory.create({
        data: { workOrderId: id, statusId: ORDER_STATUS.RECIBIDO, userId },
      });

      const row = await tx.workOrder.findUniqueOrThrow({
        where: { id },
        select: ORDER_COLUMNS,
      });
      return toOrder(row);
    });
  }

  async update(
    workshopId: number,
    id: number,
    { mileage, reportedProblem, receptionNotes }: OrderCorrections,
  ): Promise<Order | null> {
    const { count } = await this.prisma.workOrder.updateMany({
      where: { id, workshopId, currentStatusId: ORDER_STATUS.RECIBIDO },
      data: { mileage, reportedProblem, receptionNotes },
    });
    return count === 1 ? this.findById(workshopId, id) : null;
  }

  async findById(workshopId: number, id: number): Promise<Order | null> {
    const row = await this.prisma.workOrder.findUnique({
      where: { id, workshopId },
      select: ORDER_COLUMNS,
    });
    return row && toOrder(row);
  }

  async findByVehicle(
    workshopId: number,
    vehicleId: number,
  ): Promise<OrderSummary[]> {
    const rows = await this.prisma.workOrder.findMany({
      where: { workshopId, vehicleId },
      select: SUMMARY_COLUMNS,
      orderBy: NEWEST_FIRST,
    });
    return rows.map(toSummary);
  }

  async findOpenPage(
    workshopId: number,
    page: number,
    pageSize: number,
  ): Promise<{ items: OrderSummary[]; total: number }> {
    const where = openIn(workshopId);
    const [rows, total] = await Promise.all([
      this.prisma.workOrder.findMany({
        where,
        select: SUMMARY_COLUMNS,
        orderBy: NEWEST_FIRST,
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.workOrder.count({ where }),
    ]);
    return { items: rows.map(toSummary), total };
  }
}

function openIn(workshopId: number) {
  return { workshopId, currentStatusId: { not: ORDER_STATUS.ENTREGADO } };
}

function toSummary({
  currentStatus,
  vehicle: { client, ...vehicle },
  ...order
}: SummaryRow): OrderSummary {
  return { ...order, status: currentStatus, vehicle, client };
}

function toOrder({
  currentStatus,
  diagnosticType,
  diagnosticValue,
  vehicle: { carModel, client, ...vehicle },
  ...order
}: OrderRow): Order {
  return {
    ...order,
    status: currentStatus,
    diagnostic: { name: diagnosticType.name, value: diagnosticValue },
    vehicle: {
      ...vehicle,
      brand: carModel.brand.name,
      model: carModel.name,
    },
    client,
  };
}
