import { readSeedPassword } from './seed-password.js';

describe('readSeedPassword (spec 002, RF-07)', () => {
  it('RF-07: se detiene si falta SEED_PASSWORD', () => {
    expect(() => readSeedPassword({})).toThrow(
      'SEED_PASSWORD es obligatoria para ejecutar el seed',
    );
  });

  it('RF-07: se detiene si SEED_PASSWORD está vacía', () => {
    expect(() => readSeedPassword({ SEED_PASSWORD: '' })).toThrow(
      'SEED_PASSWORD es obligatoria para ejecutar el seed',
    );
  });

  it('RF-07: devuelve la contraseña configurada', () => {
    expect(readSeedPassword({ SEED_PASSWORD: 'clave-de-prueba' })).toBe(
      'clave-de-prueba',
    );
  });
});
