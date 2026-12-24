import { normalizeEmail } from './email.js';

describe('normalizeEmail', () => {
  it('RF-01: pasa a minúsculas y quita los espacios de los lados', () => {
    expect(normalizeEmail('  Ana@Correo.CL ')).toBe('ana@correo.cl');
  });

  it('RF-01: no cambia un correo que ya está bien escrito', () => {
    expect(normalizeEmail('ana@correo.cl')).toBe('ana@correo.cl');
  });
});
