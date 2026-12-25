import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { IsIntBetween } from './int-between.js';

class SampleDto {
  @IsIntBetween(0, 100, 'Fuera de rango')
  amount!: number;
}

function messagesFor(amount: unknown): string[] {
  const dto = plainToInstance(
    SampleDto,
    { amount },
    { enableImplicitConversion: true },
  );
  return validateSync(dto).flatMap((error) =>
    Object.values(error.constraints ?? {}),
  );
}

describe('IsIntBetween', () => {
  it.each([0, 50, 100])('acepta %s', (amount) => {
    expect(messagesFor(amount)).toEqual([]);
  });

  it.each([-1, 101, 1.5, '50', '', null, undefined, true])(
    'rechaza %j con un solo mensaje',
    (amount) => {
      expect(messagesFor(amount)).toEqual(['Fuera de rango']);
    },
  );
});
