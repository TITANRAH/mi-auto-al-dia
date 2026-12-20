import { readFileSync } from 'node:fs';
import { compare, hash } from 'bcryptjs';
import type { PrismaClient } from '../../src/generated/prisma/client.js';
import type { SeedData } from '../../prisma/seed/seed-data.js';
import { runSeed } from '../../prisma/seed/run-seed.js';
import { createTestPrisma } from './db-test-helpers.js';

const data = JSON.parse(
  readFileSync(
    new URL('../../prisma/seed-datos.json', import.meta.url),
    'utf8',
  ),
) as SeedData;

async function countCatalogs(prisma: PrismaClient) {
  return {
    orderStatus: await prisma.orderStatus.count(),
    region: await prisma.region.count(),
    commune: await prisma.commune.count(),
    brand: await prisma.brand.count(),
    carModel: await prisma.carModel.count(),
    workshop: await prisma.workshop.count(),
    user: await prisma.user.count(),
    vehicle: await prisma.vehicle.count(),
  };
}

describe('Datos iniciales en la base (spec 002, RF-04, RF-05 y RF-06)', () => {
  let prisma: PrismaClient;

  beforeAll(() => {
    prisma = createTestPrisma();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('RF-04: conteos 7/16/346/30/221', async () => {
    const counts = await countCatalogs(prisma);

    expect(counts).toMatchObject({
      orderStatus: 7,
      region: 16,
      commune: 346,
      brand: 30,
      carModel: 221,
    });
  });

  it('RF-04: estado 1 Recibido y 7 Entregado', async () => {
    const first = await prisma.orderStatus.findUnique({ where: { id: 1 } });
    const last = await prisma.orderStatus.findUnique({ where: { id: 7 } });

    expect(first?.name).toBe('Recibido');
    expect(last?.name).toBe('Entregado');
  });

  it('RF-04: región 13 es la Metropolitana', async () => {
    const region = await prisma.region.findUnique({ where: { id: 13 } });

    expect(region?.name).toBe('Metropolitana de Santiago');
  });

  it('RF-05: TCcars en La Florida con diagnóstico de 15000', async () => {
    const workshop = await prisma.workshop.findUnique({
      where: { rut: data.taller.rut },
      include: { commune: true, diagnosticTypes: true },
    });

    expect(workshop?.name).toBe('TCcars');
    expect(workshop?.commune.name).toBe('La Florida');
    expect(workshop?.diagnosticTypes).toContainEqual(
      expect.objectContaining({ name: 'Diagnóstico general', price: 15000 }),
    );
  });

  it('RF-05: Diego, Ignacio y Camila con hash bcrypt válido', async () => {
    const password = process.env.SEED_PASSWORD ?? '';
    const emails = [
      ...data.usuarios_taller.map((user) => user.correo),
      'camila.soto@cliente.example',
    ];
    const users = await prisma.user.findMany({
      where: { email: { in: emails } },
    });

    expect(users).toHaveLength(3);
    for (const user of users) {
      expect(user.passwordHash).toMatch(/^\$2[aby]\$10\$/);
      expect(await compare(password, user.passwordHash ?? '')).toBe(true);
      expect(user.status).toBe('ACTIVO');
    }
  });

  it('RF-05: Pedro INVITADO sin hash', async () => {
    const pedro = await prisma.user.findUnique({
      where: { email: 'pedro.rojas@cliente.example' },
    });

    expect(pedro?.status).toBe('INVITADO');
    expect(pedro?.passwordHash).toBeNull();
  });

  it('RF-05: Camila y Pedro vinculados con su vehículo', async () => {
    const workshop = await prisma.workshop.findUniqueOrThrow({
      where: { rut: data.taller.rut },
    });

    for (const client of data.clientes_demo) {
      const user = await prisma.user.findUniqueOrThrow({
        where: { email: client.correo },
        include: {
          workshopLinks: true,
          vehicles: { include: { carModel: true } },
        },
      });

      expect(user.role).toBe('CLIENTE');
      expect(user.workshopLinks.map((link) => link.workshopId)).toContain(
        workshop.id,
      );
      expect(user.vehicles.map((vehicle) => vehicle.plate)).toEqual(
        client.vehiculos.map((vehicle) => vehicle.patente),
      );
      expect(user.vehicles[0].carModel.name).toBe(client.vehiculos[0].modelo);
    }
  });

  it('RF-06: segunda ejecución sin cambios de conteo', async () => {
    const before = await countCatalogs(prisma);
    expect(before.region).toBe(16);

    await runSeed(prisma, data, await hash('otra-clave', 10));

    expect(await countCatalogs(prisma)).toEqual(before);
  });

  it('RF-06: un dato cambiado en el archivo no se aplica', async () => {
    const original = await prisma.workshop.findUniqueOrThrow({
      where: { rut: data.taller.rut },
    });
    const changed: SeedData = {
      ...data,
      taller: { ...data.taller, telefono: '+56999999999' },
    };

    await runSeed(prisma, changed, await hash('otra-clave', 10));

    const after = await prisma.workshop.findUniqueOrThrow({
      where: { rut: data.taller.rut },
    });
    expect(after.phone).toBe(original.phone);
    expect(after.phone).not.toBe('+56999999999');
  });
});
