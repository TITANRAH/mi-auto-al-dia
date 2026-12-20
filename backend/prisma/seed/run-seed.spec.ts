import { readFileSync } from 'node:fs';
import type { PrismaClient } from '../../src/generated/prisma/client.js';
import type { SeedData } from './seed-data.js';
import { runSeed } from './run-seed.js';

const data = JSON.parse(
  readFileSync(new URL('../seed-datos.json', import.meta.url), 'utf8'),
) as SeedData;

const HASH = 'hash-bcrypt-de-prueba';

function createTx() {
  let nextUserId = 100;
  return {
    $queryRaw: vi.fn().mockResolvedValue([]),
    orderStatus: { createMany: vi.fn().mockResolvedValue({ count: 7 }) },
    region: { createMany: vi.fn().mockResolvedValue({ count: 16 }) },
    commune: {
      createMany: vi.fn().mockResolvedValue({ count: 346 }),
      findFirst: vi.fn().mockResolvedValue({ id: 10 }),
    },
    brand: {
      createMany: vi.fn().mockResolvedValue({ count: 30 }),
      findMany: vi
        .fn()
        .mockResolvedValue(
          data.marcas.map((brand, i) => ({ id: i + 1, name: brand.nombre })),
        ),
    },
    carModel: {
      createMany: vi.fn().mockResolvedValue({ count: 221 }),
      findFirst: vi.fn().mockResolvedValue({ id: 20 }),
    },
    workshop: { upsert: vi.fn().mockResolvedValue({ id: 1 }) },
    diagnosticType: { upsert: vi.fn().mockResolvedValue({ id: 1 }) },
    user: {
      upsert: vi
        .fn()
        .mockImplementation(() => Promise.resolve({ id: nextUserId++ })),
    },
    workshopClient: { upsert: vi.fn().mockResolvedValue({}) },
    vehicle: { upsert: vi.fn().mockResolvedValue({ id: 1 }) },
  };
}

type FakeTx = ReturnType<typeof createTx>;

function createPrisma(tx: FakeTx) {
  const $transaction = vi.fn((fn: (t: FakeTx) => Promise<unknown>) => fn(tx));
  return { prisma: { $transaction } as unknown as PrismaClient, $transaction };
}

function userCreatedWith(tx: FakeTx, email: string) {
  const call = tx.user.upsert.mock.calls.find(
    ([args]) => (args as { where: { email: string } }).where.email === email,
  );
  if (!call) throw new Error(`No se creó el usuario ${email}`);
  return (call[0] as { create: Record<string, unknown> }).create;
}

describe('runSeed (spec 002, RF-05 y RF-06)', () => {
  it('RF-06: toda la carga ocurre dentro de una transacción', async () => {
    const tx = createTx();
    const { prisma, $transaction } = createPrisma(tx);

    await runSeed(prisma, data, HASH);

    expect($transaction).toHaveBeenCalledTimes(1);
    expect(tx.vehicle.upsert).toHaveBeenCalledTimes(2);
  });

  it('RF-06: si una escritura falla, el error se propaga y no se continúa', async () => {
    const tx = createTx();
    tx.region.createMany.mockRejectedValue(
      new Error('falla al guardar regiones'),
    );
    const { prisma } = createPrisma(tx);

    await expect(runSeed(prisma, data, HASH)).rejects.toThrow(
      'falla al guardar regiones',
    );
    expect(tx.commune.createMany).not.toHaveBeenCalled();
  });

  it('RF-06: los registros existentes no se actualizan (update vacío y skipDuplicates)', async () => {
    const tx = createTx();
    const { prisma } = createPrisma(tx);

    await runSeed(prisma, data, HASH);

    const upserts = [
      tx.workshop.upsert,
      tx.diagnosticType.upsert,
      tx.user.upsert,
      tx.workshopClient.upsert,
      tx.vehicle.upsert,
    ].flatMap((fn) =>
      fn.mock.calls.map(([args]) => args as { update: object }),
    );
    const createManys = [
      tx.orderStatus.createMany,
      tx.region.createMany,
      tx.commune.createMany,
      tx.brand.createMany,
      tx.carModel.createMany,
    ].flatMap((fn) =>
      fn.mock.calls.map(([args]) => args as { skipDuplicates: boolean }),
    );

    expect(upserts.length).toBeGreaterThan(0);
    for (const args of upserts) expect(args.update).toEqual({});
    for (const args of createManys) expect(args.skipDuplicates).toBe(true);
  });

  it('RF-05: busca comuna y modelo por nombre', async () => {
    const tx = createTx();
    const { prisma } = createPrisma(tx);

    await runSeed(prisma, data, HASH);

    expect(tx.commune.findFirst).toHaveBeenCalledWith({
      where: {
        name: 'La Florida',
        region: { name: 'Metropolitana de Santiago' },
      },
      select: { id: true },
    });
    expect(tx.carModel.findFirst).toHaveBeenCalledWith({
      where: { name: 'Yaris', brand: { name: 'Toyota' } },
      select: { id: true },
    });
    const models = tx.carModel.createMany.mock.calls[0][0] as {
      data: { brandId: number; name: string }[];
    };
    expect(models.data).toContainEqual({ brandId: 1, name: 'Sail' });
  });

  it('RF-05: Pedro se crea INVITADO sin hash; Camila, ACTIVA con el hash', async () => {
    const tx = createTx();
    const { prisma } = createPrisma(tx);

    await runSeed(prisma, data, HASH);

    expect(userCreatedWith(tx, 'pedro.rojas@cliente.example')).toMatchObject({
      status: 'INVITADO',
      passwordHash: null,
    });
    expect(userCreatedWith(tx, 'camila.soto@cliente.example')).toMatchObject({
      status: 'ACTIVO',
      passwordHash: HASH,
    });
  });
});
