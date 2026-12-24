import { normalizePhone, PHONE_PATTERN } from './phone.js';

describe('normalizePhone', () => {
  it.each([
    '9 1234 5678',
    '912345678',
    '56912345678',
    '+56 9 1234 5678',
    ' +56912345678 ',
  ])('RF-08: "%s" queda como +56912345678', (text) => {
    expect(normalizePhone(text)).toBe('+56912345678');
  });

  it.each(['', '   '])(
    'RF-08: "%s" queda como null, porque es opcional',
    (text) => {
      expect(normalizePhone(text)).toBeNull();
    },
  );
});

describe('PHONE_PATTERN', () => {
  it('RF-08: acepta un celular chileno', () => {
    expect(PHONE_PATTERN.test('+56912345678')).toBe(true);
  });

  it.each([
    ['le falta un dígito', '9 1234 567'],
    ['le sobra un dígito', '9 1234 56789'],
    ['es un teléfono fijo', '2 2345 6789'],
    ['es de otro país', '+54 9 1234 5678'],
    ['tiene letras', '9 1234 abcd'],
  ])('RF-08: rechaza el teléfono si %s', (_motivo, text) => {
    expect(PHONE_PATTERN.test(normalizePhone(text) ?? '')).toBe(false);
  });
});
