import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { IsVehicleYear } from './vehicle-year.js';

class SampleDto {
  @IsVehicleYear()
  year!: number;
}

function messagesFor(year: unknown): string[] {
  const dto = plainToInstance(
    SampleDto,
    { year },
    { enableImplicitConversion: true },
  );
  return validateSync(dto).flatMap((error) =>
    Object.values(error.constraints ?? {}),
  );
}

describe('IsVehicleYear', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2026-12-25T12:00:00Z') });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([1950, 2018, 2027])('RF-05: acepta %s', (year) => {
    expect(messagesFor(year)).toEqual([]);
  });

  it.each([1949, 2028, 2018.5, '2018', '', null])(
    'RF-05: rechaza %j',
    (year) => {
      expect(messagesFor(year)).toEqual(['Ingresa un año entre 1950 y 2027']);
    },
  );

  it('RF-05: al cambiar el año, el máximo también cambia', () => {
    vi.setSystemTime(new Date('2027-06-01T12:00:00Z'));

    expect(messagesFor(2028)).toEqual([]);
    expect(messagesFor(2029)).toEqual(['Ingresa un año entre 1950 y 2028']);
  });
});
