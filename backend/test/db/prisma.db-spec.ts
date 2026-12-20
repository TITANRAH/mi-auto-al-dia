import { Test, type TestingModule } from '@nestjs/testing';
import { AppModule } from '../../src/app.module.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';

describe('Conexión del backend a la base (spec 002, RF-09)', () => {
  let moduleRef: TestingModule;
  let prisma: PrismaService;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    prisma = moduleRef.get(PrismaService);
  });

  afterAll(async () => {
    await moduleRef.close();
  });

  it('RF-09: PrismaService está disponible en toda la aplicación (módulo global)', () => {
    expect(prisma).toBeDefined();
    expect(typeof prisma.onModuleDestroy).toBe('function');
  });

  it('RF-09: PrismaService consulta los estados de la orden', async () => {
    const statuses = await prisma.orderStatus.findMany({
      orderBy: { position: 'asc' },
    });

    expect(Array.isArray(statuses)).toBe(true);
  });
});
