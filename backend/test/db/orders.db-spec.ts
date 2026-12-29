import { randomInt, randomUUID } from 'node:crypto';
import { Test, type TestingModule } from '@nestjs/testing';
import { AppModule } from '../../src/app.module.js';
import { DiagnosticTypesService } from '../../src/catalogs/diagnostic-types.service.js';
import { UserRole } from '../../src/generated/prisma/client.js';
import { ORDER_STATUS } from '../../src/orders/order-status.js';
import { OrdersService } from '../../src/orders/orders.service.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';
import { VehiclesService } from '../../src/vehicles/vehicles.service.js';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const NOT_FOUND = { status: 404 };
const OPEN_ORDER_MESSAGE = 'Este vehículo ya tiene una orden abierta';
const MISSING_USER_ID = 2_147_483_647;

describe('Órdenes de trabajo contra la base de datos (spec 006)', () => {
  const userIds: number[] = [];
  const workshopIds: number[] = [];
  let moduleRef: TestingModule;
  let prisma: PrismaService;
  let orders: OrdersService;
  let vehicles: VehiclesService;
  let diagnosticTypes: DiagnosticTypesService;
  let modelId: number;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    prisma = moduleRef.get(PrismaService);
    orders = moduleRef.get(OrdersService, { strict: false });
    vehicles = moduleRef.get(VehiclesService, { strict: false });
    diagnosticTypes = moduleRef.get(DiagnosticTypesService, { strict: false });
    ({ id: modelId } = await prisma.carModel.findFirstOrThrow({
      where: { name: 'Yaris' },
    }));
  });

  afterAll(async () => {
    const ownedByTest = { workshopId: { in: workshopIds } };
    await prisma.statusHistory.deleteMany({
      where: { workOrder: ownedByTest },
    });
    await prisma.workOrder.deleteMany({ where: ownedByTest });
    await prisma.vehicle.deleteMany({ where: { clientId: { in: userIds } } });
    await prisma.diagnosticType.deleteMany({ where: ownedByTest });
    await prisma.workshopClient.deleteMany({ where: ownedByTest });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.workshop.deleteMany({ where: { id: { in: workshopIds } } });
    await moduleRef.close();
  });

  async function createWorkshop() {
    const commune = await prisma.commune.findFirstOrThrow();
    const { id: workshopId } = await prisma.workshop.create({
      data: {
        communeId: commune.id,
        name: 'Taller de prueba',
        rut: `${randomInt(10_000_000, 99_999_999)}-K`,
        address: 'Calle de prueba 123',
        phone: '+56911111111',
        email: 'taller@prueba.example',
      },
    });
    workshopIds.push(workshopId);
    const { id: userId } = await prisma.user.create({
      data: {
        email: `taller-${randomUUID()}@prueba.example`,
        name: 'Diego Prueba',
        role: UserRole.TALLER,
        workshopId,
      },
    });
    userIds.push(userId);
    const { id: diagnosticTypeId } = await diagnosticTypes.create(workshopId, {
      name: 'General',
      price: 15000,
    });
    return { workshopId, userId, diagnosticTypeId };
  }

  async function createVehicle(...sharedWith: number[]) {
    const { id: clientId } = await prisma.user.create({
      data: {
        email: `cuenta-${randomUUID()}@prueba.example`,
        name: 'Ana Díaz',
        role: UserRole.CLIENTE,
        workshopLinks: {
          create: sharedWith.map((workshopId) => ({ workshopId })),
        },
      },
    });
    userIds.push(clientId);
    const letters = Array.from({ length: 4 }, () => LETTERS[randomInt(26)]);
    const vehicle = await vehicles.register(sharedWith[0], clientId, {
      plate: `${letters.join('')}${randomInt(10, 100)}`,
      modelId,
      year: 2018,
      color: null,
    });
    return vehicle;
  }

  const dataFor = (diagnosticTypeId: number) => ({
    diagnosticTypeId,
    mileage: 85000,
    reportedProblem: 'Ruido al frenar',
    receptionNotes: null,
  });

  type Workshop = Awaited<ReturnType<typeof createWorkshop>>;

  const register = (workshop: Workshop, vehicleId: number) =>
    orders.register(
      workshop.workshopId,
      workshop.userId,
      vehicleId,
      dataFor(workshop.diagnosticTypeId),
    );

  const moveTo = (id: number, currentStatusId: number) =>
    prisma.workOrder.update({ where: { id }, data: { currentStatusId } });

  it('RF-03, RF-04, RF-06 (RN08): nace en Recibido, con su historial y el valor congelado', async () => {
    const workshop = await createWorkshop();
    const vehicle = await createVehicle(workshop.workshopId);

    const order = await register(workshop, vehicle.id);

    expect(order).toEqual({
      id: order.id,
      receivedAt: expect.any(Date),
      status: { id: ORDER_STATUS.RECIBIDO, name: 'Recibido' },
      mileage: 85000,
      reportedProblem: 'Ruido al frenar',
      receptionNotes: null,
      diagnostic: { name: 'General', value: 15000 },
      vehicle: {
        id: vehicle.id,
        plate: vehicle.plate,
        brand: 'Toyota',
        model: 'Yaris',
        year: 2018,
        color: null,
      },
      client: { ...vehicle.client, phone: null },
      workshop: {
        name: 'Taller de prueba',
        rut: expect.any(String),
        address: 'Calle de prueba 123',
        phone: '+56911111111',
      },
    });
    await expect(
      prisma.statusHistory.findMany({ where: { workOrderId: order.id } }),
    ).resolves.toEqual([
      expect.objectContaining({
        statusId: ORDER_STATUS.RECIBIDO,
        userId: workshop.userId,
        changedAt: expect.any(Date),
      }),
    ]);

    await diagnosticTypes.update(
      workshop.workshopId,
      workshop.diagnosticTypeId,
      { name: 'General', price: 18000 },
    );
    await expect(
      orders.getById(workshop.workshopId, order.id),
    ).resolves.toEqual(order);
  });

  it('RF-04: si falla el historial, tampoco se guarda la orden', async () => {
    const workshop = await createWorkshop();
    const vehicle = await createVehicle(workshop.workshopId);

    await expect(
      register({ ...workshop, userId: MISSING_USER_ID }, vehicle.id),
    ).rejects.toMatchObject({ code: 'P2003' });

    await expect(
      orders.listByVehicle(workshop.workshopId, vehicle.id),
    ).resolves.toEqual([]);
  });

  it('RF-05: si dos personas registran a la vez, se crea una sola orden', async () => {
    const workshop = await createWorkshop();
    const vehicle = await createVehicle(workshop.workshopId);

    const results = await Promise.allSettled([
      register(workshop, vehicle.id),
      register(workshop, vehicle.id),
    ]);

    expect(results.map((result) => result.status).toSorted()).toEqual([
      'fulfilled',
      'rejected',
    ]);
    expect(
      results.find((result) => result.status === 'rejected'),
    ).toMatchObject({ reason: { message: OPEN_ORDER_MESSAGE } });
    await expect(
      orders.listByVehicle(workshop.workshopId, vehicle.id),
    ).resolves.toHaveLength(1);
  });

  it('RF-05, RF-08: solo permite otra orden al entregar la anterior', async () => {
    const workshop = await createWorkshop();
    const vehicle = await createVehicle(workshop.workshopId);
    const first = await register(workshop, vehicle.id);

    await moveTo(first.id, 6);
    await expect(register(workshop, vehicle.id)).rejects.toThrow(
      OPEN_ORDER_MESSAGE,
    );
    await moveTo(first.id, ORDER_STATUS.ENTREGADO);
    const second = await register(workshop, vehicle.id);

    const ofVehicle = await orders.listByVehicle(
      workshop.workshopId,
      vehicle.id,
    );
    const open = await orders.listOpen(workshop.workshopId, 1);
    expect(ofVehicle.map((order) => order.id)).toEqual([second.id, first.id]);
    expect(open).toEqual({
      items: [
        {
          id: second.id,
          receivedAt: second.receivedAt,
          status: { id: ORDER_STATUS.RECIBIDO, name: 'Recibido' },
          vehicle: { id: vehicle.id, plate: vehicle.plate },
          client: vehicle.client,
        },
      ],
      total: 1,
      page: 1,
      pageSize: 20,
    });
  });

  it('RF-05 a RF-08 (RN01): cada taller ve y corrige solo sus órdenes', async () => {
    const [own, foreign] = [await createWorkshop(), await createWorkshop()];
    const vehicle = await createVehicle(own.workshopId, foreign.workshopId);
    const ownOrder = await register(own, vehicle.id);
    const corrections = dataFor(own.diagnosticTypeId);

    await expect(
      orders.getById(foreign.workshopId, ownOrder.id),
    ).rejects.toMatchObject(NOT_FOUND);
    await expect(
      orders.update(foreign.workshopId, ownOrder.id, corrections),
    ).rejects.toMatchObject(NOT_FOUND);
    await expect(
      orders.listByVehicle(foreign.workshopId, vehicle.id),
    ).resolves.toEqual([]);
    await expect(orders.listOpen(foreign.workshopId, 1)).resolves.toMatchObject(
      { items: [], total: 0 },
    );

    const foreignOrder = await register(foreign, vehicle.id);
    const seenByOwn = await orders.listByVehicle(own.workshopId, vehicle.id);
    expect(foreignOrder.id).not.toBe(ownOrder.id);
    expect(seenByOwn.map((order) => order.id)).toEqual([ownOrder.id]);
  });

  it('RF-01, RF-03 (RN01): rechaza el vehículo o el diagnóstico de otro taller', async () => {
    const [own, foreign] = [await createWorkshop(), await createWorkshop()];
    const vehicle = await createVehicle(own.workshopId);

    await expect(register(foreign, vehicle.id)).rejects.toMatchObject(
      NOT_FOUND,
    );
    await expect(
      register(
        { ...own, diagnosticTypeId: foreign.diagnosticTypeId },
        vehicle.id,
      ),
    ).rejects.toMatchObject({ status: 400 });
    await expect(
      orders.listByVehicle(own.workshopId, vehicle.id),
    ).resolves.toEqual([]);
  });

  it('RF-07: corrige solo en Recibido y no toca los demás datos', async () => {
    const workshop = await createWorkshop();
    const vehicle = await createVehicle(workshop.workshopId);
    const order = await register(workshop, vehicle.id);
    const corrections = {
      mileage: 85500,
      reportedProblem: 'Ruido al frenar\nen bajada',
      receptionNotes: 'Rayón en la puerta',
    };

    await expect(
      orders.update(workshop.workshopId, order.id, corrections),
    ).resolves.toEqual({ ...order, ...corrections });

    await moveTo(order.id, 2);
    await expect(
      orders.update(workshop.workshopId, order.id, dataFor(1)),
    ).rejects.toMatchObject({ status: 409 });
    await expect(
      orders.getById(workshop.workshopId, order.id),
    ).resolves.toMatchObject(corrections);
  });

  it('RF-08: separa las órdenes abiertas en páginas de 20, de nueva a antigua', async () => {
    const workshop = await createWorkshop();
    const vehicle = await createVehicle(workshop.workshopId);
    const start = Date.now();
    await prisma.workOrder.createMany({
      data: Array.from({ length: 21 }, (_, day) => ({
        ...dataFor(workshop.diagnosticTypeId),
        workshopId: workshop.workshopId,
        vehicleId: vehicle.id,
        currentStatusId: 2,
        diagnosticValue: 15000,
        receivedAt: new Date(start - day * 86_400_000),
      })),
    });

    const pageOne = await orders.listOpen(workshop.workshopId, 1);
    const pageTwo = await orders.listOpen(workshop.workshopId, 2);

    const dates = [...pageOne.items, ...pageTwo.items].map((order) =>
      order.receivedAt.getTime(),
    );
    expect([pageOne.items.length, pageOne.total]).toEqual([20, 21]);
    expect(dates).toEqual(dates.toSorted((a, b) => b - a));
    expect(new Set(dates).size).toBe(21);
  });
});
