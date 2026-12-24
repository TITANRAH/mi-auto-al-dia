import { applyDecorators } from '@nestjs/common';
import { Matches, MaxLength, MinLength } from 'class-validator';

export const PASSWORD_MIN_LENGTH = 8;

export const PASSWORD_MAX_LENGTH = 72;

export function IsPassword(): PropertyDecorator {
  return applyDecorators(
    MinLength(PASSWORD_MIN_LENGTH, {
      message: `La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres`,
    }),
    MaxLength(PASSWORD_MAX_LENGTH, {
      message: `La contraseña debe tener como máximo ${PASSWORD_MAX_LENGTH} caracteres`,
    }),
    Matches(/\p{L}/u, {
      message: 'La contraseña debe tener al menos una letra',
    }),
    Matches(/\d/, { message: 'La contraseña debe tener al menos un número' }),
  );
}
