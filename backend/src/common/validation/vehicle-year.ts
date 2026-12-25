import { applyDecorators } from '@nestjs/common';
import { ValidateBy } from 'class-validator';
import { RawValue } from './raw-value.js';

const MIN_YEAR = 1950;

export function IsVehicleYear(): PropertyDecorator {
  return applyDecorators(
    RawValue(),
    ValidateBy(
      {
        name: 'isVehicleYear',
        validator: {
          validate: (value: unknown) =>
            Number.isInteger(value) &&
            Number(value) >= MIN_YEAR &&
            Number(value) <= maxYear(),
        },
      },
      { message: () => `Ingresa un año entre ${MIN_YEAR} y ${maxYear()}` },
    ),
  );
}

function maxYear(): number {
  return new Date().getFullYear() + 1;
}
