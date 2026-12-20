import { config } from 'dotenv';
import { PrismaPg } from '@prisma/adapter-pg';
import { Prisma, PrismaClient } from '../../src/generated/prisma/client.js';

config({ quiet: true });

export function createTestPrisma(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      'DATABASE_URL es obligatoria para ejecutar npm run test:db',
    );
  }
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

class RollbackSignal extends Error {}

export async function inRolledBackTransaction(
  prisma: PrismaClient,
  fn: (tx: Prisma.TransactionClient) => Promise<void>,
): Promise<void> {
  try {
    await prisma.$transaction(
      async (tx) => {
        await fn(tx);
        throw new RollbackSignal();
      },
      { maxWait: 10000, timeout: 30000 },
    );
  } catch (error) {
    if (!(error instanceof RollbackSignal)) throw error;
  }
}

export interface WorkOrderFixture {
  regionId: number;
  communeId: number;
  workshopId: number;
  workshopUserId: number;
  clientId: number;
  vehicleId: number;
  workOrderId: number;
  statusHistoryId: number;
  photoId: number;
  quoteId: number;
  quoteItemId: number;
}

export async function createWorkOrderFixture(
  tx: Prisma.TransactionClient,
): Promise<WorkOrderFixture> {
  const region = await tx.region.create({ data: { name: 'Región de prueba' } });
  const commune = await tx.commune.create({
    data: { regionId: region.id, name: 'Comuna de prueba' },
  });
  const workshop = await tx.workshop.create({
    data: {
      communeId: commune.id,
      name: 'Taller de prueba',
      rut: '11111111-1',
      address: 'Calle de prueba 123',
      phone: '+56911111111',
      email: 'taller@prueba.example',
    },
  });
  const workshopUser = await tx.user.create({
    data: {
      workshopId: workshop.id,
      email: 'mecanico@prueba.example',
      passwordHash: 'hash-de-prueba',
      name: 'Mecánico de prueba',
      role: 'TALLER',
      status: 'ACTIVO',
    },
  });
  const client = await tx.user.create({
    data: {
      email: 'cliente@prueba.example',
      name: 'Cliente de prueba',
      role: 'CLIENTE',
    },
  });
  const diagnosticType = await tx.diagnosticType.create({
    data: {
      workshopId: workshop.id,
      name: 'Diagnóstico de prueba',
      price: 15000,
    },
  });
  const brand = await tx.brand.create({ data: { name: 'Marca de prueba' } });
  const carModel = await tx.carModel.create({
    data: { brandId: brand.id, name: 'Modelo de prueba' },
  });
  const vehicle = await tx.vehicle.create({
    data: {
      clientId: client.id,
      carModelId: carModel.id,
      plate: 'ZZZZ99',
      year: 2020,
    },
  });
  const status = await tx.orderStatus.upsert({
    where: { id: 1 },
    create: { id: 1, name: 'Recibido', position: 1 },
    update: {},
  });
  const workOrder = await tx.workOrder.create({
    data: {
      workshopId: workshop.id,
      vehicleId: vehicle.id,
      diagnosticTypeId: diagnosticType.id,
      currentStatusId: status.id,
      mileage: 85000,
      reportedProblem: 'Ruido al frenar',
      diagnosticValue: 15000,
    },
  });
  const statusHistory = await tx.statusHistory.create({
    data: {
      workOrderId: workOrder.id,
      statusId: status.id,
      userId: workshopUser.id,
    },
  });
  const photo = await tx.photo.create({
    data: {
      workOrderId: workOrder.id,
      statusHistoryId: statusHistory.id,
      url: 'https://prueba.example/foto.jpg',
      fileKey: 'clave-de-prueba',
    },
  });
  const quote = await tx.quote.create({
    data: { workOrderId: workOrder.id, number: 1, type: 'PRINCIPAL' },
  });
  const quoteItem = await tx.quoteItem.create({
    data: {
      quoteId: quote.id,
      description: 'Pastillas de freno',
      itemType: 'REPUESTO',
      value: 30000,
    },
  });

  return {
    regionId: region.id,
    communeId: commune.id,
    workshopId: workshop.id,
    workshopUserId: workshopUser.id,
    clientId: client.id,
    vehicleId: vehicle.id,
    workOrderId: workOrder.id,
    statusHistoryId: statusHistory.id,
    photoId: photo.id,
    quoteId: quote.id,
    quoteItemId: quoteItem.id,
  };
}
