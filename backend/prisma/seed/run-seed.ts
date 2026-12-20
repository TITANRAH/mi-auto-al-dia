import type {
  Prisma,
  PrismaClient,
} from '../../src/generated/prisma/client.js';
import type { SeedData, SeedUser } from './seed-data.js';

function idOf(ids: Map<string, number>, name: string, what: string): number {
  const id = ids.get(name);
  if (id === undefined) {
    throw new Error(`No se encontró ${what} "${name}" en los datos iniciales`);
  }
  return id;
}

function hashFor(user: SeedUser, passwordHash: string): string | null {
  return user.contrasena === 'SEED_PASSWORD' ? passwordHash : null;
}

export async function runSeed(
  prisma: PrismaClient,
  data: SeedData,
  passwordHash: string,
): Promise<void> {
  await prisma.$transaction(
    async (tx: Prisma.TransactionClient) => {
      await tx.orderStatus.createMany({
        data: data.estado_orden.map((status) => ({
          id: status.id_estado,
          name: status.nombre,
          position: status.posicion,
        })),
        skipDuplicates: true,
      });

      await tx.region.createMany({
        data: data.regiones.map((region) => ({
          id: Number(region.codigo_cut),
          name: region.nombre,
        })),
        skipDuplicates: true,
      });
      await tx.$queryRaw`SELECT setval(pg_get_serial_sequence('region', 'id_region'), (SELECT MAX(id_region) FROM region))`;

      await tx.commune.createMany({
        data: data.regiones.flatMap((region) =>
          region.comunas.map((name) => ({
            regionId: Number(region.codigo_cut),
            name,
          })),
        ),
        skipDuplicates: true,
      });

      await tx.brand.createMany({
        data: data.marcas.map((brand) => ({ name: brand.nombre })),
        skipDuplicates: true,
      });
      const brands = await tx.brand.findMany({
        where: { name: { in: data.marcas.map((brand) => brand.nombre) } },
        select: { id: true, name: true },
      });
      const brandIds = new Map(brands.map((brand) => [brand.name, brand.id]));
      await tx.carModel.createMany({
        data: data.marcas.flatMap((brand) =>
          brand.modelos.map((name) => ({
            brandId: idOf(brandIds, brand.nombre, 'la marca'),
            name,
          })),
        ),
        skipDuplicates: true,
      });

      const commune = await tx.commune.findFirst({
        where: {
          name: data.taller.comuna,
          region: { name: data.taller.region },
        },
        select: { id: true },
      });
      if (!commune) {
        throw new Error(
          `No se encontró la comuna "${data.taller.comuna}" en los datos iniciales`,
        );
      }
      const workshop = await tx.workshop.upsert({
        where: { rut: data.taller.rut },
        create: {
          communeId: commune.id,
          name: data.taller.nombre,
          rut: data.taller.rut,
          address: data.taller.direccion,
          phone: data.taller.telefono,
          email: data.taller.correo,
        },
        update: {},
      });

      for (const diagnostic of data.tipo_diagnostico) {
        await tx.diagnosticType.upsert({
          where: {
            workshopId_name: {
              workshopId: workshop.id,
              name: diagnostic.nombre,
            },
          },
          create: {
            workshopId: workshop.id,
            name: diagnostic.nombre,
            price: diagnostic.precio,
          },
          update: {},
        });
      }

      for (const user of data.usuarios_taller) {
        await tx.user.upsert({
          where: { email: user.correo },
          create: {
            workshopId: workshop.id,
            email: user.correo,
            passwordHash: hashFor(user, passwordHash),
            name: user.nombre,
            phone: user.telefono,
            role: user.rol,
            status: user.estado,
          },
          update: {},
        });
      }

      for (const client of data.clientes_demo) {
        const user = await tx.user.upsert({
          where: { email: client.correo },
          create: {
            email: client.correo,
            passwordHash: hashFor(client, passwordHash),
            name: client.nombre,
            phone: client.telefono,
            role: client.rol,
            status: client.estado,
          },
          update: {},
        });
        await tx.workshopClient.upsert({
          where: {
            workshopId_clientId: { workshopId: workshop.id, clientId: user.id },
          },
          create: { workshopId: workshop.id, clientId: user.id },
          update: {},
        });
        for (const vehicle of client.vehiculos) {
          const carModel = await tx.carModel.findFirst({
            where: { name: vehicle.modelo, brand: { name: vehicle.marca } },
            select: { id: true },
          });
          if (!carModel) {
            throw new Error(
              `No se encontró el modelo "${vehicle.marca} ${vehicle.modelo}" en los datos iniciales`,
            );
          }
          await tx.vehicle.upsert({
            where: { plate: vehicle.patente },
            create: {
              clientId: user.id,
              carModelId: carModel.id,
              plate: vehicle.patente,
              year: vehicle.anio,
              color: vehicle.color,
            },
            update: {},
          });
        }
      }
    },
    { timeout: 60000 },
  );
}
