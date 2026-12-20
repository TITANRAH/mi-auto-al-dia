import { readFileSync } from 'node:fs';
import type { SeedData } from './seed-data.js';

const raw = readFileSync(
  new URL('../seed-datos.json', import.meta.url),
  'utf8',
);
const data = JSON.parse(raw) as SeedData;

const BCRYPT_HASH = /\$2[aby]\$\d{2}\$/;

describe('Archivo de datos iniciales (spec 002, RF-07)', () => {
  it('RF-07: el archivo de datos no contiene contraseñas ni hashes', () => {
    const users = [...data.usuarios_taller, ...data.clientes_demo];

    for (const user of users) {
      expect([null, 'SEED_PASSWORD']).toContain(user.contrasena);
    }
    expect(raw).not.toMatch(BCRYPT_HASH);
  });
});
