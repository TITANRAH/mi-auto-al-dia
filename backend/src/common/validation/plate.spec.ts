import { normalizePlate, PLATE_PATTERN } from './plate.js';

describe('normalizePlate', () => {
  it.each([
    ['kxtr-21', 'KXTR21'],
    [' KX TR 21 ', 'KXTR21'],
    ['BB.12.34', 'BB1234'],
    ['KXTR21', 'KXTR21'],
  ])('RF-02: convierte "%s" en "%s"', (text, plate) => {
    expect(normalizePlate(text)).toBe(plate);
  });
});

describe('PLATE_PATTERN', () => {
  it.each(['KXTR21', 'BB1234'])('RF-02: acepta %s', (plate) => {
    expect(plate).toMatch(PLATE_PATTERN);
  });

  it.each(['HOLA', 'KXTR2', 'KXTR211', 'K1TR21', 'BBB123', 'ÑXTR21', ''])(
    'RF-02: rechaza "%s"',
    (plate) => {
      expect(plate).not.toMatch(PLATE_PATTERN);
    },
  );
});
