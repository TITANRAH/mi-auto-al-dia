import { generateAccessCode, hashAccessCode } from './access-code.js';

describe('código del enlace', () => {
  it('RF-05, RF-10: genera 64 caracteres hexadecimales', () => {
    expect(generateAccessCode()).toMatch(/^[0-9a-f]{64}$/);
  });

  it('RF-05, RF-10: 1000 códigos generados son todos distintos', () => {
    const codes = Array.from({ length: 1000 }, () => generateAccessCode());
    expect(new Set(codes).size).toBe(1000);
  });

  it('RF-06, RF-14: el mismo código da siempre el mismo hash', () => {
    expect(hashAccessCode('abc123')).toBe(hashAccessCode('abc123'));
  });

  it('RF-06, RF-14: códigos distintos dan hashes distintos', () => {
    expect(hashAccessCode('abc123')).not.toBe(hashAccessCode('xyz999'));
  });

  it('RF-05, RF-10: el hash mide 64 caracteres y no contiene el código', () => {
    const hash = hashAccessCode('abc123');
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toContain('abc123');
  });
});
