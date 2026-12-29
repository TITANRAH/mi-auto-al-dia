import { formatDateTime, formatMileage } from './order';

describe('formatDateTime', () => {
  it('RF-06: muestra la hora de Chile en verano (UTC-3)', () => {
    expect(formatDateTime('2026-12-29T01:30:00.000Z')).toBe(
      '28-12-2026, 22:30',
    );
  });

  it('RF-06: muestra la hora de Chile en invierno (UTC-4)', () => {
    expect(formatDateTime('2026-07-01T16:05:00.000Z')).toBe(
      '01-07-2026, 12:05',
    );
  });

  it('RF-06: la medianoche es 00:00', () => {
    expect(formatDateTime('2026-12-29T03:00:00.000Z')).toBe(
      '29-12-2026, 00:00',
    );
  });
});

describe('formatMileage', () => {
  it.each([
    [0, '0 km'],
    [850, '850 km'],
    [85000, '85.000 km'],
    [999999, '999.999 km'],
  ])('RF-06: muestra %i como "%s"', (mileage, text) => {
    expect(formatMileage(mileage)).toBe(text);
  });
});
