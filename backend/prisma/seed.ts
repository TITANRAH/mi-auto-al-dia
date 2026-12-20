import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { hash } from 'bcryptjs';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import type { SeedData } from './seed/seed-data.js';
import { readSeedPassword } from './seed/seed-password.js';
import { runSeed } from './seed/run-seed.js';

async function main(): Promise<void> {
  const password = readSeedPassword(process.env);
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL es obligatoria para ejecutar el seed');
  }
  const data = JSON.parse(
    readFileSync(new URL('./seed-datos.json', import.meta.url), 'utf8'),
  ) as SeedData;

  const passwordHash = await hash(password, 10);

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });
  try {
    await runSeed(prisma, data, passwordHash);
    process.stdout.write('Datos iniciales cargados\n');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(
    `${error instanceof Error ? error.message : String(error)}\n`,
  );
  process.exitCode = 1;
});
