import { applyDecorators } from '@nestjs/common';
import { ValidateBy } from 'class-validator';
import { RawValue } from './raw-value.js';

export function IsIntBetween(
  min: number,
  max: number,
  message: string,
): PropertyDecorator {
  return applyDecorators(
    RawValue(),
    ValidateBy(
      {
        name: 'isIntBetween',
        validator: {
          validate: (value: unknown) =>
            Number.isInteger(value) &&
            Number(value) >= min &&
            Number(value) <= max,
        },
      },
      { message },
    ),
  );
}
