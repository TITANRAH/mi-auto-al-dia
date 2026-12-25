import { randomInt, randomUUID } from 'node:crypto';
import { Test, type TestingModule } from '@nestjs/testing';
import { AppModule } from '../../src/app.module.js';
import { DiagnosticTypesService } from '../../src/catalogs/diagnostic-types.service.js';
import { UserRole } from '../../src/generated/prisma/client.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';
import { VehiclesService } from '../../src/vehicles/vehicles.service.js';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const NOT_FOUND = { status: 404 };

describe('Vehículos y diagnósticos contra la base de datos (spec 005)', () => {
  const clientIds: number[] = [];
  const workshopIds: number[] = [];
  let moduleRef: TestingModule;
  let prisma: PrismaService;
  let vehicles: VehiclesService;
  let diagnosticTypes: DiagnosticTypesService;
  let modelId: number;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    prisma = moduleRef.get(PrismaService);
    vehicles = moduleRef.get(VehiclesService, { strict: false });
    diagnosticTypes = moduleRef.get(DiagnosticTypesService, { strict: false });
    ({ id: modelId } = await prisma.carModel.findFirstOrThrow({
      where: { name: 'Yaris' },
    }));
  });

  afterAll(async () => {
    const ownedByTest = { workshopId: { in: workshopIds } };
    await prisma.workOrder.deleteMany({ where: ownedByTest });
    await prisma.vehicle.deleteMany({ where: { clientId: { in: clientIds } } });
    await prisma.diagnosticType.deleteMany({ where: ownedByTest });
    await prisma.workshopClient.deleteMany({ where: ownedByTest });
    await prisma.user.deleteMany({ where: { id: { in: clientIds } } });
    await prisma.workshop.deleteMany({ where: { id: { in: workshopIds } } });
    await moduleRef.close();
  });

  async function createWorkshop(): Promise<number> {
    const commune = await prisma.commune.findFirstOrThrow();
    const { id } = await prisma.workshop.create({
      data: {
        communeId: commune.id,
        name: 'Taller de prueba',
        rut: `${randomInt(10_000_000, 99_999_999)}-K`,
        address: 'Calle de prueba 123',
        phone: '+56911111111',
        email: 'taller@prueba.example',
      },
    });
    workshopIds.push(id);
    return id;
  }

  async function createClient(
    workshopId: number,
    name = 'Ana Díaz',
  ): Promise<number> {
    const { id } = await prisma.user.create({
      data: {
        email: `cuenta-${randomUUID()}@prueba.example`,
        name,
        role: UserRole.CLIENTE,
        workshopLinks: { create: { workshopId } },
      },
    });
    clientIds.push(id);
    return id;
  }

  function randomPlate(): string {
    const letters = Array.from({ length: 4 }, () => LETTERS[randomInt(26)]);
    return `${letters.join('')}${randomInt(10, 100)}`;
  }

  const dataFor = (plate = randomPlate()) => ({
    plate,
    modelId,
    year: 2018,
    color: null,
  });

  it('RF-01, RF-06: el vehículo registrado se ve con su marca, modelo y cliente', async () => {
    const workshopId = await createWorkshop();
    const clientId = await createClient(workshopId);
    const data = dataFor();

    const vehicle = await vehicles.register(workshopId, clientId, data);

    expect(vehicle).toEqual({
      id: vehicle.id,
      plate: data.plate,
      year: 2018,
      color: null,
      brand: { id: expect.any(Number), name: 'Toyota' },
      model: { id: modelId, name: 'Yaris' },
      client: { id: clientId, name: 'Ana Díaz' },
      hasOrders: false,
    });
    await expect(vehicles.getById(workshopId, vehicle.id)).resolves.toEqual(
      vehicle,
    );
    await expect(vehicles.listByClient(workshopId, clientId)).resolves.toEqual([
      vehicle,
    ]);
  });

  it('RF-06, RF-07 (RN01): un taller no ve ni edita los vehículos de otro', async () => {
    const [own, foreign] = [await createWorkshop(), await createWorkshop()];
    const clientId = await createClient(own);
    const data = dataFor();
    const { id } = await vehicles.register(own, clientId, data);

    await expect(vehicles.getById(foreign, id)).rejects.toMatchObject(
      NOT_FOUND,
    );
    await expect(
      vehicles.update(foreign, id, { ...data, color: 'Azul' }),
    ).rejects.toMatchObject(NOT_FOUND);
    await expect(
      vehicles.listByClient(foreign, clientId),
    ).rejects.toMatchObject(NOT_FOUND);
    await expect(
      vehicles.register(foreign, clientId, dataFor()),
    ).rejects.toMatchObject(NOT_FOUND);
    await expect(vehicles.list(foreign, '', 1)).resolves.toMatchObject({
      total: 0,
    });
    await expect(vehicles.getById(own, id)).resolves.toMatchObject({
      color: null,
    });
  });

  it('RF-06: un cliente de dos talleres se ve en ambos', async () => {
    const [first, second] = [await createWorkshop(), await createWorkshop()];
    const clientId = await createClient(first);
    await prisma.workshopClient.create({
      data: { workshopId: second, clientId },
    });
    const { id } = await vehicles.register(first, clientId, dataFor());

    await expect(vehicles.getById(second, id)).resolves.toMatchObject({ id });
  });

  it('RF-03: la patente repetida se explica sin revelar a otro taller', async () => {
    const [own, foreign] = [await createWorkshop(), await createWorkshop()];
    const data = dataFor();
    const ownClient = await createClient(own);
    await vehicles.register(own, ownClient, data);
    const foreignClient = await createClient(foreign);
    const other = await vehicles.register(foreign, foreignClient, dataFor());

    await expect(vehicles.register(own, ownClient, data)).rejects.toThrow(
      'Esta patente ya está registrada en tu taller',
    );
    await expect(
      vehicles.register(foreign, foreignClient, data),
    ).rejects.toThrow('No se puede registrar esta patente');
    await expect(vehicles.update(foreign, other.id, data)).rejects.toThrow(
      'No se puede registrar esta patente',
    );
  });

  it('RF-03: si dos personas registran la misma patente a la vez, se guarda una', async () => {
    const workshopId = await createWorkshop();
    const clientId = await createClient(workshopId);
    const data = dataFor();

    const results = await Promise.allSettled([
      vehicles.register(workshopId, clientId, data),
      vehicles.register(workshopId, clientId, data),
    ]);

    expect(results.map((result) => result.status).toSorted()).toEqual([
      'fulfilled',
      'rejected',
    ]);
    expect(
      results.find((result) => result.status === 'rejected'),
    ).toMatchObject({
      reason: { message: 'Esta patente ya está registrada en tu taller' },
    });
  });

  it('RF-06: busca por patente o cliente, ordena y separa en páginas de 20', async () => {
    const workshopId = await createWorkshop();
    const ana = await createClient(workshopId, 'Ana Díaz');
    const raro = await createClient(workshopId, 'Juan 100%_real');
    const plates = new Set<string>();
    while (plates.size < 21) plates.add(randomPlate());
    const [first, ...others] = plates;
    await vehicles.register(workshopId, raro, dataFor(first));
    await prisma.vehicle.createMany({
      data: others.map((plate) => ({
        clientId: ana,
        carModelId: modelId,
        plate,
        year: 2018,
      })),
    });
    const totalFor = async (search: string) =>
      (await vehicles.list(workshopId, search, 1)).total;

    const pageOne = await vehicles.list(workshopId, '', 1);
    const pageTwo = await vehicles.list(workshopId, '', 2);

    expect(
      [...pageOne.items, ...pageTwo.items].map((vehicle) => vehicle.plate),
    ).toEqual([...plates].toSorted());
    expect([pageOne.items.length, pageOne.total]).toEqual([20, 21]);
    const written = `${first.slice(0, 4).toLowerCase()}-${first.slice(4)}`;
    await expect(totalFor(written)).resolves.toBe(1);
    await expect(totalFor('ANA')).resolves.toBeGreaterThanOrEqual(20);
    await expect(totalFor('100%_')).resolves.toBe(1);
    await expect(totalFor('%')).resolves.toBe(1);
    await expect(totalFor('-')).resolves.toBe(0);
  });

  it('RF-07: con una orden, la patente queda bloqueada y lo demás se edita', async () => {
    const workshopId = await createWorkshop();
    const clientId = await createClient(workshopId);
    const data = dataFor();
    const { id } = await vehicles.register(workshopId, clientId, data);
    const corrected = await vehicles.update(workshopId, id, dataFor());
    const { id: diagnosticTypeId } = await diagnosticTypes.create(workshopId, {
      name: 'General',
      price: 15000,
    });
    const order = await prisma.workOrder.create({
      data: {
        workshopId,
        vehicleId: id,
        diagnosticTypeId,
        currentStatusId: 1,
        mileage: 1000,
        reportedProblem: 'Ruido al frenar',
        diagnosticValue: 15000,
      },
    });

    await expect(vehicles.update(workshopId, id, data)).rejects.toMatchObject({
      status: 409,
    });
    await expect(
      vehicles.update(workshopId, id, {
        ...data,
        plate: corrected.plate,
        color: 'Azul',
      }),
    ).resolves.toMatchObject({
      plate: corrected.plate,
      color: 'Azul',
      hasOrders: true,
    });

    await diagnosticTypes.update(workshopId, diagnosticTypeId, {
      name: 'General',
      price: 18000,
    });
    await expect(
      prisma.workOrder.findUniqueOrThrow({ where: { id: order.id } }),
    ).resolves.toMatchObject({ diagnosticValue: 15000 });
  });

  it('RF-08 a RF-11 (RN01): cada taller maneja solo sus diagnósticos', async () => {
    const [own, foreign] = [await createWorkshop(), await createWorkshop()];
    const data = { name: 'Escáner', price: 20000 };
    const created = await diagnosticTypes.create(own, data);

    expect(created).toEqual({ id: created.id, ...data, active: true });
    await expect(
      diagnosticTypes.create(own, { name: 'ESCÁNER', price: 1 }),
    ).rejects.toMatchObject({ status: 409 });
    await expect(diagnosticTypes.list(foreign)).resolves.toEqual([]);
    await expect(
      diagnosticTypes.update(foreign, created.id, data),
    ).rejects.toMatchObject(NOT_FOUND);
    await expect(
      diagnosticTypes.setActive(foreign, created.id, false),
    ).rejects.toMatchObject(NOT_FOUND);
    await expect(diagnosticTypes.create(foreign, data)).resolves.toMatchObject(
      data,
    );

    await diagnosticTypes.setActive(own, created.id, false);
    await expect(diagnosticTypes.list(own)).resolves.toEqual([
      { ...created, active: false },
    ]);
  });
});
